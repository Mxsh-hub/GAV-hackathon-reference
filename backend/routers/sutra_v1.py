import base64
import json
import uuid
from fastapi import APIRouter, Depends, Request, UploadFile
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.database import get_db
from backend.llm import route_message
from backend.models import CraftRecord, InboundEvent, LedgerEntry, Member, Order, OrderEscrow, utcnow
from backend.services.image_normalizer import normalize_product_photo
from backend.services.rag_norms import lookup_norms
from backend.services.sutra_domain import (
    CRAFT_CATALOG,
    build_beckn_catalog_json,
    compute_cluster_split,
    compute_pricing_tiers,
    evaluate_capacity_and_swarm,
    evaluate_dealer_offer,
    get_craft,
)

router = APIRouter(prefix='/api/v1', tags=['sutra-v1'])


class FlexModel(BaseModel):
    model_config = ConfigDict(extra='allow')


class WhatsAppMemberInboundRequest(FlexModel):
    craftId: str = 'pochampally-ikat'
    senderPhone: str = ''
    messageType: str = 'text'
    text: str = ''
    orderId: str | None = None


class WhatsAppLeaderDecisionRequest(FlexModel):
    orderId: str | None = None
    craftId: str = 'pochampally-ikat'
    decision: str = 'APPROVE'
    unitPrice: float = 0
    quantity: int = Field(default=1, ge=1)


class WhatsAppDealerNegotiateRequest(FlexModel):
    craftId: str = 'pochampally-ikat'
    dealerPhone: str = ''
    offerText: str = ''
    lockedFloor: int | None = None
    recommendedWholesale: int | None = None
    preset: str | None = None
    currentProposal: dict | None = None


class OndcOrderIntakeRequest(FlexModel):
    itemId: str = 'SHG-BAG-001'
    quantity: int = Field(default=50, ge=1)
    lockedUnitPrice: int = Field(default=79, ge=1)
    triggerClusterSwarm: bool = False
    shgWomenCount: int = Field(default=15, ge=1)
    weeklyCapacityPerWoman: int = Field(default=12, ge=1)
    committedUnits: int = Field(default=0, ge=0)


class OndcCatalogGenerateRequest(FlexModel):
    itemId: str = 'SHG-BAG-001'
    fairPriceFloorInr: int = Field(default=79, ge=1)
    scaleReference: str = 'INR_10_NOTE'
    priceInr: int | None = None
    availableQty: int = 180
    shgName: str = 'Ujala Mahila SHG · Jaipur'
    cityCode: str = 'std:0141'
    isPaused: bool = False
    name: str = 'Handwoven SHG Cotton-Jute Tote Bag'
    shortDesc: str = 'Handwoven natural cotton-jute tote with indigo border. Isolated Golden Sample (Engine 3), calibrated via ₹10 note.'
    dimensionsCm: str = '36 × 28 × 12 cm'


class OrderEscrowPatchRequest(FlexModel):
    escrowStatus: str = 'ADVANCE_RELEASED'
    advanceAmountInr: int = 0
    makerQrCount: int = 0
    varianceAccepted: bool = True
    indiapostLotId: str | None = None


class PricingOracleRequest(FlexModel):
    craftId: str | None = None
    rawMaterialCost: float = Field(ge=0)
    masterDays: float = Field(ge=0)
    dailyFairWage: float = Field(ge=0)
    hiddenHouseholdLabor: float | None = None
    includeHiddenLabor: bool | None = None
    includeHiddenHouseholdLabor: bool | None = None
    wholesaleMarginSpread: float | None = None
    retailToWholesaleRatio: float | None = None


class NegotiatorEvalRequest(FlexModel):
    craftId: str = 'pochampally-ikat'
    offerText: str = ''
    lockedFloor: int | None = None
    recommendedWholesale: int | None = None
    preset: str | None = None
    currentProposal: dict | None = None


async def _ensure_crafts_seeded(db: AsyncSession) -> list[dict]:
    existing = (await db.execute(select(CraftRecord))).scalars().all()
    if existing:
        out = []
        for row in existing:
            try:
                out.append(json.loads(row.profile_json))
            except ValueError:
                pass
        if out:
            return out
    for craft in CRAFT_CATALOG:
        if not await db.get(CraftRecord, craft['id']):
            db.add(CraftRecord(
                id=craft['id'],
                craft_name=craft['craftName'],
                short_name=craft['shortName'],
                category=craft['category'],
                gi_code=craft['giCode'],
                origin_city=craft['originCity'],
                cluster_location=craft['clusterLocation'],
                unit_label=craft['unitLabel'],
                moq=craft['moq'],
                default_order_qty=craft['defaultOrderQty'],
                lead_time_days=craft['leadTimeDays'],
                walk_away_floor_inr=craft['pricing']['walkAwayFloor'],
                recommended_wholesale_inr=craft['pricing']['recommendedWholesale'],
                recommended_retail_inr=craft['pricing']['recommendedRetail'],
                profile_json=json.dumps(craft),
            ))
    await db.commit()
    return [dict(c) for c in CRAFT_CATALOG]


@router.post('/whatsapp/member/inbound')
async def whatsapp_member_inbound(body: WhatsAppMemberInboundRequest, db: AsyncSession = Depends(get_db)):
    craft = get_craft(body.craftId)
    ev = InboundEvent(
        channel='whatsapp',
        sender_role='member',
        craft_id=craft['id'],
        order_id=body.orderId,
        event_type=body.messageType,
        payload_json=body.model_dump_json(),
    )
    db.add(ev)
    await db.commit()

    ack_text = f"Logged {body.messageType} for {craft['shortName']} ({craft['giCode']})."
    if body.text.strip():
        try:
            llm_res = await route_message([{'role': 'user', 'content': body.text}])
            content = llm_res.get('choices', [{}])[0].get('message', {}).get('content')
            if content:
                ack_text = content
        except Exception:
            pass
    return {
        'status': 'received',
        'mode': 'live',
        'eventId': ev.id,
        'craftId': craft['id'],
        'senderPhone': body.senderPhone,
        'messageType': body.messageType,
        'ackText': ack_text,
    }


@router.post('/whatsapp/leader/decision')
async def whatsapp_leader_decision(body: WhatsAppLeaderDecisionRequest, db: AsyncSession = Depends(get_db)):
    craft = get_craft(body.craftId)
    resolved_order_id = body.orderId or f"ORD-{craft['id'][:3].upper()}-2026"
    decision = body.decision.upper()

    ev = InboundEvent(
        channel='whatsapp',
        sender_role='leader',
        craft_id=craft['id'],
        order_id=resolved_order_id,
        event_type=f'LEADER_{decision}',
        payload_json=body.model_dump_json(),
    )
    db.add(ev)

    order = await db.get(Order, resolved_order_id)
    if order:
        order.status = 'CONTRACT_LOCKED' if decision == 'APPROVE' else 'COUNTERED'

    escrow_status = 'ADVANCE_RELEASED' if decision == 'APPROVE' else 'COUNTER_PROPOSED'
    adv_pct = craft['swarm']['advanceRequiredPercent']
    advance_inr = int(round(body.unitPrice * body.quantity * (adv_pct / 100.0)))
    escrow = await db.get(OrderEscrow, resolved_order_id)
    if not escrow:
        escrow = OrderEscrow(
            order_id=resolved_order_id,
            escrow_status=escrow_status,
            advance_amount_inr=advance_inr,
            maker_qr_count=len(compute_cluster_split(craft, body.quantity, int(round(body.unitPrice)))),
            variance_accepted=True,
            payload_json=body.model_dump_json(),
            updated_at=utcnow(),
        )
        db.add(escrow)
    else:
        escrow.escrow_status = escrow_status
        escrow.advance_amount_inr = advance_inr
        escrow.updated_at = utcnow()
    await db.commit()

    return {
        'status': 'recorded',
        'mode': 'live',
        'eventId': ev.id,
        'orderId': resolved_order_id,
        'craftId': craft['id'],
        'decision': decision,
        'unitPrice': body.unitPrice,
        'quantity': body.quantity,
        'escrowStatus': escrow_status,
        'advanceAmountInr': advance_inr,
    }


@router.post('/whatsapp/dealer/negotiate')
async def whatsapp_dealer_negotiate(body: WhatsAppDealerNegotiateRequest, db: AsyncSession = Depends(get_db)):
    evaluated = evaluate_dealer_offer(
        craft_id=body.craftId,
        offer_text=body.offerText,
        locked_floor=body.lockedFloor,
        recommended_wholesale=body.recommendedWholesale,
        current_proposal=body.currentProposal,
        preset=body.preset,
    )
    db.add(InboundEvent(
        channel='whatsapp',
        sender_role='dealer',
        craft_id=body.craftId,
        event_type=evaluated['nextState'],
        payload_json=body.model_dump_json(),
    ))
    await db.commit()
    return {'status': 'evaluated', 'mode': 'live', **evaluated}


@router.post('/ondc/orders/intake')
async def ondc_order_intake(body: OndcOrderIntakeRequest, db: AsyncSession = Depends(get_db)):
    floor_inr = 79 if body.itemId == 'SHG-BAG-001' else get_craft(body.itemId)['pricing']['walkAwayFloor']
    locked_price = max(int(body.lockedUnitPrice), int(floor_inr))
    floor_protected = int(body.lockedUnitPrice) < int(floor_inr)
    cap = evaluate_capacity_and_swarm(
        shg_women_count=body.shgWomenCount,
        weekly_capacity_per_woman=body.weeklyCapacityPerWoman,
        committed_units=body.committedUnits,
        incoming_order_qty=body.quantity,
    )
    use_swarm = cap['routingMode'] == 'CLUSTER_SWARM' or body.triggerClusterSwarm
    routing_mode = 'CLUSTER_SWARM' if use_swarm else 'SINGLE_SHG_ALLOCATION'
    shgs_required = max(2, cap['shgsRequired']) if use_swarm else cap['shgsRequired']
    women_engaged = (
        shgs_required * body.shgWomenCount
        if use_swarm
        else cap['womenEngaged']
    )
    order_id = f"ONDC-{uuid.uuid4().hex[:6].upper()}"
    order = Order(
        id=order_id,
        product_type=body.itemId,
        quantity=body.quantity,
        buyer_offer_paise=int(body.lockedUnitPrice) * body.quantity * 100,
        true_floor_paise=int(floor_inr) * body.quantity * 100,
        unit_wage_paise=2800,
        status='CLUSTER_SWARM' if use_swarm else 'ALLOCATED',
        spec_json=json.dumps({'itemId': body.itemId, 'routingMode': routing_mode, 'shgsRequired': shgs_required}),
    )
    db.add(order)
    db.add(InboundEvent(
        channel='ondc',
        sender_role='buyer',
        order_id=order_id,
        event_type='ONDC_ORDER_INTAKE',
        payload_json=body.model_dump_json(),
    ))
    await db.commit()
    return {
        'status': 'accepted',
        'mode': 'live',
        'orderId': order_id,
        'itemId': body.itemId,
        'quantity': body.quantity,
        'lockedUnitPrice': locked_price,
        'floorProtected': floor_protected,
        'totalInr': body.quantity * locked_price,
        'routingMode': routing_mode,
        'shgsRequired': shgs_required,
        'womenEngaged': women_engaged,
        'autoPaused': cap['listingAutoPaused'],
    }


@router.post('/ondc/catalog/generate')
async def ondc_catalog_generate(body: OndcCatalogGenerateRequest):
    catalog = build_beckn_catalog_json(
        item_id=body.itemId,
        floor_inr=body.fairPriceFloorInr,
        price_inr=body.priceInr,
        available_qty=body.availableQty,
        shg_name=body.shgName,
        city_code=body.cityCode,
        is_paused=body.isPaused,
        name=body.name,
        short_desc=body.shortDesc,
        dimensions_cm=body.dimensionsCm,
        scale_reference=body.scaleReference,
    )
    return {'status': 'generated', 'mode': 'live', 'catalog': catalog}


@router.get('/db/crafts')
async def db_get_crafts(db: AsyncSession = Depends(get_db)):
    crafts = await _ensure_crafts_seeded(db)
    members = (await db.execute(select(Member).where(Member.active == True))).scalars().all()
    norms = await lookup_norms('craft wage floor cloth norm')
    return {
        'crafts': crafts,
        'members': [
            {
                'id': m.id,
                'name': m.name,
                'capacity_qty': m.capacity_qty,
                'wage_floor_paise_hour': m.wage_floor_paise_hour,
                'active': m.active,
            }
            for m in members
        ],
        'norms': norms,
    }


@router.get('/db/shg/{cluster_id}/ledger')
async def db_get_shg_ledger(cluster_id: str, db: AsyncSession = Depends(get_db)):
    craft = get_craft(cluster_id) if cluster_id in {'pochampally-ikat', 'moradabad-brass', 'channapatna-toys'} else None
    members = (await db.execute(select(Member).where(Member.active == True))).scalars().all()
    ledger_rows = (
        await db.execute(select(LedgerEntry).where(LedgerEntry.order_id == cluster_id).order_by(LedgerEntry.id))
    ).scalars().all()
    if not ledger_rows:
        ledger_rows = (
            await db.execute(select(LedgerEntry).where(LedgerEntry.order_id == 'demo-500-tote').order_by(LedgerEntry.id))
        ).scalars().all()
    escrow = await db.get(OrderEscrow, cluster_id)
    cluster_split = (
        compute_cluster_split(craft, craft['defaultOrderQty'], craft['pricing']['recommendedWholesale'])
        if craft
        else []
    )
    return {
        'clusterId': cluster_id,
        'craft': craft['id'] if craft else None,
        'clusterSplit': cluster_split,
        'members': [
            {
                'id': m.id,
                'name': m.name,
                'capacity_qty': m.capacity_qty,
                'wage_floor_paise_hour': m.wage_floor_paise_hour,
            }
            for m in members
        ],
        'ledgerEntries': [
            {
                'id': e.id,
                'order_id': e.order_id,
                'member_id': e.member_id,
                'entry_type': e.entry_type,
                'amount_paise': e.amount_paise,
                'description': e.description,
                'variance_status': e.variance_status,
                'variance_pct': e.variance_pct,
                'entry_hash': e.entry_hash,
            }
            for e in ledger_rows
        ],
        'escrow': (
            {
                'escrowStatus': escrow.escrow_status,
                'advanceAmountInr': escrow.advance_amount_inr,
                'makerQrCount': escrow.maker_qr_count,
                'varianceAccepted': escrow.variance_accepted,
                'indiapostLotId': escrow.indiapost_lot_id,
            }
            if escrow
            else None
        ),
    }


@router.patch('/db/orders/{order_id}/escrow')
async def db_patch_order_escrow(order_id: str, body: OrderEscrowPatchRequest, db: AsyncSession = Depends(get_db)):
    escrow = await db.get(OrderEscrow, order_id)
    if not escrow:
        escrow = OrderEscrow(
            order_id=order_id,
            escrow_status=body.escrowStatus,
            advance_amount_inr=body.advanceAmountInr,
            maker_qr_count=body.makerQrCount,
            variance_accepted=body.varianceAccepted,
            indiapost_lot_id=body.indiapostLotId,
            payload_json=body.model_dump_json(),
            updated_at=utcnow(),
        )
        db.add(escrow)
    else:
        escrow.escrow_status = body.escrowStatus
        escrow.advance_amount_inr = body.advanceAmountInr
        escrow.maker_qr_count = body.makerQrCount
        escrow.variance_accepted = body.varianceAccepted
        escrow.indiapost_lot_id = body.indiapostLotId
        escrow.payload_json = body.model_dump_json()
        escrow.updated_at = utcnow()
    await db.commit()
    return {
        'status': 'updated',
        'orderId': escrow.order_id,
        'escrowStatus': escrow.escrow_status,
        'advanceAmountInr': escrow.advance_amount_inr,
        'makerQrCount': escrow.maker_qr_count,
        'varianceAccepted': escrow.variance_accepted,
        'indiapostLotId': escrow.indiapost_lot_id,
        'updatedAt': escrow.updated_at.isoformat() if escrow.updated_at else None,
    }


@router.post('/aiml/vision/calibrate')
async def aiml_vision_calibrate(request: Request):
    craft_id = 'pochampally-ikat'
    mode = 'opencv'
    preserve = True
    normalized_url = None
    image_bytes = None

    if 'application/json' in request.headers.get('content-type', ''):
        data = await request.json()
        craft_id = str(data.get('craftId') or craft_id)
        mode = str(data.get('mode') or mode)
        preserve = bool(data.get('preserveOriginalCraftPixels', True))
        if isinstance(data.get('imageBase64'), str) and data['imageBase64'].strip():
            raw_b64 = data['imageBase64'].split(',', 1)[-1]
            image_bytes = base64.b64decode(raw_b64)
    else:
        form = await request.form()
        craft_id = str(form.get('craftId') or craft_id)
        mode = str(form.get('mode') or mode)
        upload = form.get('file')
        if isinstance(upload, UploadFile):
            image_bytes = await upload.read()

    if image_bytes:
        norm = normalize_product_photo(image_bytes)
        normalized_url = norm['normalized_url']

    craft = get_craft(craft_id)
    return {
        'status': 'calibrated',
        'mode': 'live',
        'craftId': craft['id'],
        'pipelineMode': mode,
        'preserveOriginalCraftPixels': preserve,
        'vision': craft['vision'],
        'normalizedUrl': normalized_url,
    }


@router.post('/aiml/pricing/oracle')
async def aiml_pricing_oracle(body: PricingOracleRequest):
    craft = get_craft(body.craftId) if body.craftId else None
    hidden_labor = (
        body.hiddenHouseholdLabor
        if body.hiddenHouseholdLabor is not None
        else (craft['pricing']['hiddenHouseholdLabor'] if craft else 0)
    )
    include_hidden = (
        body.includeHiddenLabor
        if body.includeHiddenLabor is not None
        else (body.includeHiddenHouseholdLabor if body.includeHiddenHouseholdLabor is not None else True)
    )
    spread = (
        body.wholesaleMarginSpread
        if body.wholesaleMarginSpread is not None
        else (
            max(0, craft['pricing']['recommendedWholesale'] - craft['pricing']['walkAwayFloor'])
            if craft
            else 550
        )
    )
    ratio = (
        body.retailToWholesaleRatio
        if body.retailToWholesaleRatio is not None
        else (
            round(craft['pricing']['recommendedRetail'] / max(1, craft['pricing']['recommendedWholesale']), 2)
            if craft
            else 1.56
        )
    )
    tiers = compute_pricing_tiers(
        raw_material_cost=body.rawMaterialCost,
        master_days=body.masterDays,
        daily_fair_wage=body.dailyFairWage,
        hidden_household_labor=hidden_labor,
        include_hidden_labor=include_hidden,
        wholesale_margin_spread=spread,
        retail_to_wholesale_ratio=ratio,
    )
    norms = await lookup_norms(f"{craft['shortName'] if craft else 'craft'} fair wage floor")
    return {
        **tiers,
        'craftId': craft['id'] if craft else None,
        'ragNorms': norms,
    }


@router.post('/aiml/negotiator/evaluate')
async def aiml_negotiator_evaluate(body: NegotiatorEvalRequest):
    return evaluate_dealer_offer(
        craft_id=body.craftId,
        offer_text=body.offerText,
        locked_floor=body.lockedFloor,
        recommended_wholesale=body.recommendedWholesale,
        current_proposal=body.currentProposal,
        preset=body.preset,
    )

import json
import math
import os
import re
import uuid

import cv2
from fastapi import APIRouter, Depends, HTTPException, Request
from PIL import Image, ImageDraw, UnidentifiedImageError
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.datastructures import UploadFile

from backend.config import settings
from backend.database import get_db
from backend.llm import call_chat_text, route_message
from backend.models import Assignment, LedgerEntry, Member, Order, PayoutBatch, Rescue, QASample
from backend.routers.ledger import append_entry
from backend.services.allocator import distribute_capacity
from backend.services.bom_audit import variance
from backend.services.image_normalizer import (
    normalize_product_photo,
    normalize_receipt_photo,
    render_qa_comparison_image,
)
from backend.services.qa_vision import score_and_feedback
from backend.services.uploads import save_upload, url_to_path
from backend.services.vision_ocr import extract_receipt
from backend.services.voice_stt import classify_text_language_ai, transcribe_and_classify


router = APIRouter(prefix='/api/v1', tags=['frontend-compatibility'])

DEFAULT_PWA_MEMBERS = [
    ('sunita', 'Sunita', 40),
    ('kavya', 'Kavya', 110),
    ('meena', 'Meena', 110),
    ('priya', 'Priya', 120),
    ('asha', 'Asha', 120),
]


async def _ensure_order(
    db: AsyncSession,
    order_id: str = 'demo-500-tote',
    product_type: str = 'tote bag',
) -> Order:
    order = await db.get(Order, order_id)
    if order:
        return order
    order = Order(
        id=order_id,
        product_type=product_type,
        quantity=500,
        buyer_offer_paise=2700000,
        true_floor_paise=3950000,
        unit_wage_paise=7900,
        status='INTAKE',
        spec_json='{}',
    )
    db.add(order)
    try:
        await db.flush()
    except IntegrityError:
        await db.rollback()
        existing_order = await db.get(Order, order_id)
        if existing_order:
            return existing_order
        raise
    return order


async def _ensure_pwa_order_and_members(db: AsyncSession, order_id: str) -> Order:
    order = await _ensure_order(db, order_id, 'cotton tote bag')
    existing_members = {
        m.id: m
        for m in (await db.execute(select(Member))).scalars().all()
    }
    for mid, name, _ in DEFAULT_PWA_MEMBERS:
        if mid not in existing_members:
            member = Member(id=mid, name=name, capacity_qty=140, wage_floor_paise_hour=9000, active=True)
            db.add(member)
            existing_members[mid] = member
    await db.flush()

    existing_assignments = (
        await db.execute(select(Assignment).where(Assignment.order_id == order.id))
    ).scalars().all()
    if not existing_assignments:
        for mid, _, qty in DEFAULT_PWA_MEMBERS:
            db.add(Assignment(
                order_id=order.id,
                member_id=mid,
                quantity=qty,
                piece_rate_paise=3400,
                cloth_meters=max(1, round(qty * 0.4)),
            ))
        await db.flush()
    return order


def _ensure_default_golden_image() -> str:
    demo_dir = os.path.join(settings.UPLOAD_DIR, 'demo')
    os.makedirs(demo_dir, exist_ok=True)
    path = os.path.join(demo_dir, 'golden_tote.png')
    if not os.path.exists(path):
        golden = Image.new('RGB', (518, 518), (128, 128, 128))
        draw = ImageDraw.Draw(golden)
        draw.rectangle((95, 60, 422, 458), fill=(172, 126, 90), outline=(60, 45, 35), width=8)
        draw.line((150, 80, 150, 20), fill=(60, 45, 35), width=14)
        draw.line((365, 80, 365, 20), fill=(60, 45, 35), width=14)
        golden.save(path, format='PNG')
    return f"{settings.public_base_url}/uploads/demo/golden_tote.png"


async def _llm_context(text: str) -> dict:
    if not text:
        return {'unavailable': True}
    try:
        return await route_message([{'role': 'user', 'content': text}])
    except Exception as exc:
        return {'unavailable': True, 'error': str(exc)}


def _parse_quantity(text: str, default: int) -> int:
    match = re.search(r'(\d+)\s*(?:units?|pcs|pieces?|sets?|dupattas?|bags?|urlis?)', text, re.I)
    return int(match.group(1)) if match else default


def _parse_rupee(text: str) -> int | None:
    match = re.search(r'(?:₹|rs\.?|inr)\s*([\d,]+)', text, re.I)
    return int(match.group(1).replace(',', '')) if match else None


def _parse_days(text: str, default: int = 14) -> int:
    match = re.search(r'(\d+)\s*days?', text, re.I)
    return max(5, int(match.group(1))) if match else default


def _pricing_values(payload: dict) -> dict:
    def rounded(value: float) -> int:
        return math.floor(value + 0.5)

    def number(camel: str, snake: str, default: float = 0) -> float:
        try:
            value = float(payload.get(camel, payload.get(snake, default)))
        except (TypeError, ValueError) as exc:
            raise HTTPException(422, f'{camel} must be a number') from exc
        if not math.isfinite(value) or value < 0:
            raise HTTPException(422, f'{camel} must be a finite non-negative number')
        return value

    raw_material = number('rawMaterialCost', 'raw_material_cost')
    master_days = number('masterDays', 'master_days')
    daily_wage = number('dailyFairWage', 'daily_fair_wage')
    hidden_labor = number('hiddenHouseholdLabor', 'hidden_household_labor')
    margin = number('wholesaleMarginSpread', 'wholesale_margin_spread')
    retail_ratio = number('retailToWholesaleRatio', 'retail_to_wholesale_ratio', 1)
    if not master_days.is_integer() or not 1 <= master_days <= 365:
        raise HTTPException(422, 'masterDays must be between 1 and 365')
    if not 1 <= retail_ratio <= 10:
        raise HTTPException(422, 'retailToWholesaleRatio must be between 1 and 10')

    include_hidden = bool(
        payload.get('includeHiddenLabor', payload.get('include_hidden_labor', True))
    )
    master_labor = max(0, rounded(master_days * daily_wage))
    floor = max(
        0,
        rounded(raw_material)
        + master_labor
        + (rounded(hidden_labor) if include_hidden else 0),
    )
    wholesale = floor + rounded(max(0, margin))
    retail = rounded(wholesale * retail_ratio)
    return {
        'rawMaterialCost': rounded(raw_material),
        'masterDays': int(master_days),
        'dailyFairWage': rounded(daily_wage),
        'hiddenHouseholdLabor': rounded(hidden_labor),
        'includeHiddenLabor': include_hidden,
        'wholesaleMarginSpread': rounded(margin),
        'retailToWholesaleRatio': retail_ratio,
        'floor': floor,
        'wholesale': wholesale,
        'retail': retail,
        'masterLaborTotal': master_labor,
    }


def _model_summary(result: dict) -> tuple[str, str]:
    if result.get('unavailable') or result.get('offline'):
        return 'unavailable', 'Model unavailable; deterministic guardrails still protected the quote.'
    message = result.get('choices', [{}])[0].get('message', {})
    content = message.get('content') if isinstance(message, dict) else None
    if isinstance(content, str) and content.strip():
        return 'online', content.strip()[:500]
    return 'online', 'Model reviewed the request; price and capacity decisions remain deterministic.'


@router.post('/whatsapp/member/inbound')
async def member_inbound(payload: dict, db: AsyncSession = Depends(get_db)):
    member_id = str(payload.get('memberId') or payload.get('senderPhone') or payload.get('member_id') or 'sunita')
    craft_id = str(payload.get('craftId') or 'demo')
    text = str(payload.get('text') or '')
    message_type = str(payload.get('messageType') or 'text')
    order = await _ensure_order(db)
    llm = await _llm_context(text)
    entry = await append_entry(
        db,
        order_id=order.id,
        member_id=member_id if member_id in {'sunita', 'kavya', 'meena', 'priya', 'asha'} else None,
        entry_type='MEMBER_UPDATE',
        amount_paise=0,
        description=f'{message_type}: {text}',
        voice_transcript=text if message_type in {'voice', 'audio'} else None,
    )
    spec = json.loads(order.spec_json or '{}')
    inbound = spec.setdefault('member_inbound', [])
    inbound.append({'craft_id': craft_id, 'member_id': member_id, 'message_type': message_type, 'text': text})
    order.spec_json = json.dumps(spec)
    await db.commit()
    return {'accepted': True, 'entry_id': entry.id, 'entry_hash': entry.entry_hash, 'llm': llm}


@router.post('/whatsapp/leader/decision')
async def leader_decision(payload: dict, db: AsyncSession = Depends(get_db)):
    wrapped_payload = payload.get('body')
    if str(payload.get('method') or '').strip().upper() == 'POST' and isinstance(wrapped_payload, dict):
        payload = wrapped_payload

    decision = str(payload.get('decision') or '').strip().upper()
    if decision not in {'REQUEST_APPROVAL', 'APPROVE', 'COUNTER'}:
        raise HTTPException(422, 'decision must be REQUEST_APPROVAL, APPROVE, or COUNTER')
    order_id = str(payload.get('orderId') or payload.get('order_id') or 'demo-500-tote')
    strict_workflow = order_id != 'demo-500-tote'
    order = await _ensure_order(db, order_id)
    try:
        unit_price = int(payload.get('unitPrice', payload.get('unit_price', 0)))
        quantity = int(payload.get('quantity', order.quantity))
    except (TypeError, ValueError) as exc:
        raise HTTPException(422, 'unitPrice and quantity must be integers') from exc
    spec = json.loads(order.spec_json or '{}')
    negotiation = spec.get('dealer_negotiation', {})
    plan = spec.get('swarm_plan', {})

    if strict_workflow:
        if not 1 <= quantity <= 100_000 or unit_price <= 0:
            raise HTTPException(422, 'quantity and unitPrice must be positive and within limits')
        pricing = spec.get('pricing_oracle', {})
        floor = int(pricing.get('floor') or 0)
        if floor and unit_price < floor:
            raise HTTPException(422, f'Unit price cannot be below the INR {floor} cost floor')

        if decision == 'REQUEST_APPROVAL':
            if negotiation.get('state') != 'SWARM_QUOTED':
                raise HTTPException(409, 'Evaluate a valid dealer offer before dispatching it')
            if (
                unit_price != int(negotiation.get('unit_price_inr') or 0)
                or quantity != int(negotiation.get('quantity') or 0)
            ):
                raise HTTPException(409, 'Dispatched terms must match the persisted dealer quote')
            variance_accepted = bool(payload.get('varianceAccepted', False))
            if negotiation.get('variance_required') and not variance_accepted:
                raise HTTPException(409, 'The handmade variance clause must be accepted first')
            negotiation['state'] = 'AWAITING_LEADER_APPROVAL'
            negotiation['variance_accepted'] = variance_accepted
            order.status = 'AWAITING_LEADER_APPROVAL'
        elif decision == 'APPROVE':
            if negotiation.get('state') != 'AWAITING_LEADER_APPROVAL':
                raise HTTPException(409, 'Dispatch the quote for leader approval first')
            if (
                unit_price != int(negotiation.get('unit_price_inr') or 0)
                or quantity != int(negotiation.get('quantity') or 0)
            ):
                raise HTTPException(409, 'Approved terms must match the quote sent to the leader')
            allocations = plan.get('allocations') or []
            if not allocations:
                raise HTTPException(409, 'A persisted cluster allocation is required to approve')
            members = {
                member.id: member
                for member in (
                    await db.execute(select(Member).where(Member.active == True))
                ).scalars().all()
            }
            existing = (
                await db.execute(select(Assignment).where(Assignment.order_id == order.id))
            ).scalars().all()
            assignments_by_member = {assignment.member_id: assignment for assignment in existing}
            used_member_ids = set()
            for allocation in allocations:
                member_id = str(allocation.get('memberId') or '')
                allocated_qty = int(allocation.get('units') or 0)
                member = members.get(member_id)
                if not member or allocated_qty <= 0 or allocated_qty > member.capacity_qty:
                    raise HTTPException(409, 'Cluster allocation no longer fits active member capacity')
                used_member_ids.add(member_id)
                assignment = assignments_by_member.get(member_id)
                if assignment:
                    assignment.quantity = allocated_qty
                    assignment.piece_rate_paise = unit_price * 100
                    assignment.cloth_meters = allocated_qty
                else:
                    db.add(Assignment(
                        order_id=order.id,
                        member_id=member_id,
                        quantity=allocated_qty,
                        piece_rate_paise=unit_price * 100,
                        cloth_meters=allocated_qty,
                    ))
            for assignment in existing:
                if assignment.member_id not in used_member_ids:
                    await db.delete(assignment)
            negotiation['state'] = 'CONTRACT_LOCKED'
            order.status = 'CONTRACT_LOCKED'
            order.quantity = quantity
            order.buyer_offer_paise = unit_price * quantity * 100
            order.true_floor_paise = floor * quantity * 100
        else:
            if negotiation.get('state') != 'AWAITING_LEADER_APPROVAL':
                raise HTTPException(409, 'A quote must be awaiting approval before it can be countered')
            negotiation['state'] = 'COUNTERED'
            negotiation['unit_price_inr'] = unit_price
            negotiation['quantity'] = quantity
            order.status = 'COUNTERED'
            order.quantity = quantity
            order.buyer_offer_paise = unit_price * quantity * 100
            order.true_floor_paise = floor * quantity * 100
            plan['unit_price_inr'] = unit_price
            for allocation in plan.get('allocations', []):
                allocation['payoutInr'] = round(
                    int(allocation['units']) * unit_price
                    * float(plan.get('maker_proceeds_share', 100)) / 100
                )
    else:
        order.quantity = quantity
        order.status = 'CONTRACT_LOCKED' if decision == 'APPROVE' else 'COUNTERED'

    spec['dealer_negotiation'] = negotiation
    spec['swarm_plan'] = plan
    spec['leader_decision'] = {
        'decision': decision,
        'unit_price_inr': unit_price,
        'quantity': quantity,
    }
    order.spec_json = json.dumps(spec)
    entry = await append_entry(
        db,
        order_id=order.id,
        entry_type='ADJUSTMENT',
        amount_paise=0,
        description=f'SHG leader {decision.lower()} at INR {unit_price} for {quantity} units',
    )
    await db.commit()
    return {
        'accepted': True,
        'order_id': order.id,
        'status': order.status,
        'decision': decision,
        'entry_hash': entry.entry_hash,
    }


@router.post('/whatsapp/leader/dealer-chat')
async def leader_dealer_chat(payload: dict, db: AsyncSession = Depends(get_db)):
    craft_id = str(payload.get('craftId') or payload.get('craft_id') or 'pochampally-ikat')
    order_id = str(payload.get('orderId') or payload.get('order_id') or f'agent-{craft_id}')
    dealer_name = str(payload.get('dealerName') or 'B2B Dealer')
    leader_name = str(payload.get('leaderName') or 'SHG Leader')
    craft_name = str(payload.get('craftName') or craft_id)
    unit_label = str(payload.get('unitLabel') or 'unit')
    text = str(payload.get('text') or '').strip()
    if not text:
        raise HTTPException(422, 'Message text is required')

    floor = int(payload.get('lockedFloor') or 0)
    wholesale = int(payload.get('recommendedWholesale') or max(floor, 1))
    quantity = int(payload.get('quantity') or 20)
    deadline_days = int(payload.get('deadlineDays') or 14)
    advance_pct = int(payload.get('advancePercent') or 35)

    order = await _ensure_order(db, order_id, craft_id)
    spec = json.loads(order.spec_json or '{}')
    history = spec.setdefault('dealer_chat', [])
    history.append({'sender': leader_name, 'role': 'leader', 'text': text})

    offered_price = _parse_rupee(text)
    parsed_qty = _parse_quantity(text, quantity)
    parsed_days = _parse_days(text, deadline_days)
    accepts_terms = bool(re.search(r'\b(accept|ok|confirmed|deal|agree|done|send|approve)\b', text, re.I))
    asks_advance = bool(re.search(r'advance|escrow|upi|deposit|payment', text, re.I))
    asks_sample = bool(re.search(r'sample|photo|quality|dye|dispatch|date|timeline|days', text, re.I))

    reply_text = None
    if not settings.MOCK_MODE and (settings.GEMINI_API_KEY or settings.OPENROUTER_API_KEY):
        ai_prompt = (
            f'You are {dealer_name}, a pragmatic Indian B2B craft buyer negotiating directly on WhatsApp '
            f'with SHG Leader {leader_name} for {craft_name} ({parsed_qty} {unit_label}s, '
            f'protected floor ₹{floor}/{unit_label}, fair wholesale ₹{wholesale}/{unit_label}, '
            f'{advance_pct}% material advance, {parsed_days}-day delivery).\n'
            f'SHG Leader wrote: "{text}"\n'
            'Reply concisely in 1-2 realistic WhatsApp sentences from the dealer perspective. '
            'Respect their fair floor or ask practical B2B questions (dispatch schedule, sample photo, advance UPI link, or quantity confirmation).'
        )
        reply_text = await call_chat_text(ai_prompt)

    next_unit_price = offered_price if (offered_price and offered_price >= floor) else wholesale
    if not reply_text:
        if offered_price and offered_price >= floor:
            reply_text = (
                f'Noted {leader_name} ji. Let us proceed at ₹{next_unit_price:,}/{unit_label} for '
                f'{parsed_qty} {unit_label}s with {advance_pct}% UPI advance and {parsed_days}-day pickup.'
            )
        elif asks_advance:
            reply_text = (
                f'Agreed on {advance_pct}% raw-material advance via UPI Escrow once you share the final '
                f'order confirmation for {parsed_qty} {unit_label}s @ ₹{wholesale:,}/{unit_label}.'
            )
        elif asks_sample:
            reply_text = (
                f'Please share the latest Day-2 / Golden Sample photo in our thread. If ready within '
                f'{parsed_days} days, we confirm {parsed_qty} {unit_label}s at ₹{wholesale:,}/{unit_label}.'
            )
        elif accepts_terms:
            reply_text = (
                f'Confirmed! Proceeding with {parsed_qty} {unit_label}s @ ₹{wholesale:,}/{unit_label}. '
                'Please share this confirmation with your SHG group to lock pickup.'
            )
        else:
            reply_text = (
                f'Thanks {leader_name} ji — we are reviewing {parsed_qty} {unit_label}s at '
                f'₹{wholesale:,}/{unit_label} ({parsed_days}d window, {advance_pct}% escrow). '
                'Let us know once your artisan group confirms availability.'
            )

    history.append({'sender': dealer_name, 'role': 'dealer', 'text': reply_text})
    spec['dealer_chat'] = history[-40:]
    order.spec_json = json.dumps(spec)

    entry = await append_entry(
        db,
        order_id=order.id,
        entry_type='DEALER_CHAT',
        amount_paise=next_unit_price * parsed_qty * 100,
        description=f'{leader_name} -> {dealer_name}: {text[:250]}',
    )
    await db.commit()
    return {
        'accepted': True,
        'order_id': order.id,
        'dealer_name': dealer_name,
        'dealer_reply': reply_text,
        'suggested_unit_price': next_unit_price,
        'suggested_quantity': parsed_qty,
        'suggested_days': parsed_days,
        'entry_hash': entry.entry_hash,
    }


@router.post('/whatsapp/dealer/negotiate')
async def dealer_negotiate(payload: dict, db: AsyncSession = Depends(get_db)):
    return await negotiator_evaluate(payload, db)


@router.post('/ondc/orders/intake')
async def ondc_order_intake(payload: dict, db: AsyncSession = Depends(get_db)):
    item_id = str(payload.get('itemId') or payload.get('item_id') or 'SHG-BAG-001')
    quantity = int(payload.get('quantity') or 500)
    unit_price_inr = int(payload.get('lockedUnitPrice') or payload.get('locked_unit_price') or payload.get('unitPrice') or 79)
    trigger_swarm = bool(payload.get('triggerClusterSwarm'))
    committed_units = int(payload.get('committedUnits') or payload.get('committed_units') or 0)
    available_women = int(payload.get('availableWomen') or payload.get('available_women') or 0)
    member_capacity_payload = payload.get('memberCapacities') or payload.get('member_capacities') or []
    catalog_items = payload.get('catalogItems') or payload.get('catalog_items') or []
    order_id = f'ONDC-{uuid.uuid4().hex[:8].upper()}'
    buyer_offer_paise = unit_price_inr * 100 * quantity
    floor_paise = 3950000 if quantity == 500 else unit_price_inr * 100 * quantity
    order = Order(
        id=order_id,
        product_type=item_id,
        quantity=quantity,
        buyer_offer_paise=buyer_offer_paise,
        true_floor_paise=floor_paise,
        unit_wage_paise=7900,
        status='CLUSTER_SWARM' if trigger_swarm else 'ALLOCATED',
        spec_json=json.dumps({
            'item_id': item_id,
            'locked_unit_price_inr': unit_price_inr,
            'trigger_cluster_swarm': trigger_swarm,
            'committed_units': committed_units,
            'available_women': available_women,
            'member_capacities': member_capacity_payload,
            'catalog_items': catalog_items,
        }),
    )
    db.add(order)
    await db.flush()
    members = (
        await db.execute(select(Member).where(Member.active == True).order_by(Member.id))
    ).scalars().all()
    allocation_members = [{'id': member.id, 'capacity_qty': member.capacity_qty} for member in members]
    requested_capacity = None
    if member_capacity_payload:
        available_payload = [
            member
            for member in member_capacity_payload
            if bool(member.get('available', True))
        ]
        configured_members = []
        for index, member in enumerate(available_payload):
            if index >= len(members):
                break
            capacity = max(
                0,
                int(member.get('weeklyCapacity') or member.get('weekly_capacity') or 0),
            )
            if capacity > 0:
                configured_members.append({
                    'id': members[index].id,
                    'capacity_qty': capacity,
                })
        requested_capacity = sum(
            max(0, int(member.get('weeklyCapacity') or member.get('weekly_capacity') or 0))
            for member in available_payload
        )
        allocation_members = configured_members

    allocation_capacity = sum(member['capacity_qty'] for member in allocation_members)
    available_capacity = (
        requested_capacity if requested_capacity is not None else allocation_capacity
    )
    can_allocate_current_order = (
        allocation_capacity >= quantity
        and committed_units + quantity <= available_capacity
    )
    allocation_status = 'ALLOCATED'
    if can_allocate_current_order:
        try:
            allocations = distribute_capacity(quantity, allocation_members)
        except ValueError as exc:
            if not trigger_swarm:
                raise HTTPException(422, str(exc)) from exc
            allocations = []
            allocation_status = 'AWAITING_PEER_CAPACITY'
    elif trigger_swarm:
        allocations = []
        allocation_status = 'AWAITING_PEER_CAPACITY'
    elif not allocation_members:
        raise HTTPException(422, 'No available member capacity for this order')
    else:
        raise HTTPException(422, 'Available member capacity is below the order and committed load')

    for allocation in allocations:
        db.add(Assignment(
            order_id=order_id,
            member_id=allocation['member_id'],
            quantity=allocation['quantity'],
            piece_rate_paise=unit_price_inr * 100,
            cloth_meters=allocation['cloth_meters'],
        ))
    order.status = (
        'AWAITING_CLUSTER_CAPACITY'
        if allocation_status == 'AWAITING_PEER_CAPACITY'
        else 'ALLOCATED'
    )
    order_spec = json.loads(order.spec_json or '{}')
    order_spec['allocation_status'] = allocation_status
    order_spec['allocated_units'] = sum(allocation['quantity'] for allocation in allocations)
    order.spec_json = json.dumps(order_spec)
    stock_capacity = available_capacity
    entry = await append_entry(
        db,
        order_id=order_id,
        entry_type='ONDC_INTAKE',
        amount_paise=buyer_offer_paise,
        description=f'{quantity} units at INR {unit_price_inr} via ONDC',
    )
    await db.commit()
    return {
        'order_id': order_id,
        'item_id': item_id,
        'quantity': quantity,
        'locked_unit_price_paise': unit_price_inr * 100,
        'routing_mode': 'CLUSTER_SWARM' if trigger_swarm else 'DIRECT',
        'total_inr': quantity * unit_price_inr,
        'auto_paused': committed_units + quantity >= stock_capacity,
        'entry_hash': entry.entry_hash,
        'allocation_status': allocation_status,
    }


@router.post('/ondc/catalog/generate')
async def generate_catalog(payload: dict, db: AsyncSession = Depends(get_db)):
    item_id = str(payload.get('itemId') or payload.get('item_id') or 'SHG-BAG-001')
    floor_inr = int(payload.get('fairPriceFloorInr') or payload.get('fair_price_floor_inr') or 79)
    catalog_items = payload.get('catalogItems') or payload.get('catalog_items') or []
    available_qty = int(payload.get('availableQty') or payload.get('available_qty') or 0)
    member_capacities = payload.get('memberCapacities') or payload.get('member_capacities') or []
    available_women = int(payload.get('availableWomen') or payload.get('available_women') or 0)
    order = await _ensure_order(db)
    spec = json.loads(order.spec_json or '{}')
    spec['ondc_catalog'] = {
        'item_id': item_id,
        'fair_price_floor_inr': floor_inr,
        'available_qty': available_qty,
        'available_women': available_women,
        'member_capacities': member_capacities,
        'catalog_items': catalog_items,
    }
    order.spec_json = json.dumps(spec)
    entry = await append_entry(
        db,
        order_id=order.id,
        entry_type='CATALOG_GENERATED',
        amount_paise=floor_inr * 100,
        description=f'ONDC Beckn catalog for {item_id}',
    )
    await db.commit()
    return {'accepted': True, 'item_id': item_id, 'fair_price_floor_inr': floor_inr, 'listing_status': 'FLOOR_PROTECTED', 'entry_hash': entry.entry_hash}


@router.post('/aiml/pricing/oracle')
async def pricing_oracle(payload: dict, db: AsyncSession = Depends(get_db)):
    craft_id = str(payload.get('craftId') or payload.get('craft_id') or 'demo')
    order_id = str(payload.get('orderId') or payload.get('order_id') or f'agent-{craft_id}')
    pricing = _pricing_values(payload.get('pricingInputs') or payload)
    if pricing['floor'] <= 0:
        raise HTTPException(422, 'Pricing inputs must produce a positive cost floor')
    order = await _ensure_order(db, order_id, craft_id)
    order.true_floor_paise = pricing['floor'] * max(1, order.quantity) * 100
    spec = json.loads(order.spec_json or '{}')
    previous_pricing = spec.get('pricing_oracle') or {}
    same_calculation = all(
        previous_pricing.get(key) == value
        for key, value in {
            **pricing,
            'order_id': order_id,
            'craft_id': craft_id,
        }.items()
    )
    if same_calculation and previous_pricing.get('entry_hash'):
        await db.commit()
        return {
            'order_id': order_id,
            'floor': pricing['floor'],
            'wholesale': pricing['wholesale'],
            'retail': pricing['retail'],
            'masterLaborTotal': pricing['masterLaborTotal'],
            'entry_hash': previous_pricing['entry_hash'],
        }
    entry = await append_entry(
        db,
        order_id=order.id,
        entry_type='PRICING_ORACLE',
        amount_paise=pricing['floor'] * 100,
        description=(
            f"Pricing oracle: floor INR {pricing['floor']}, "
            f"wholesale INR {pricing['wholesale']}, retail INR {pricing['retail']}"
        ),
    )
    spec['pricing_oracle'] = {
        **pricing,
        'order_id': order_id,
        'craft_id': craft_id,
        'entry_hash': entry.entry_hash,
    }
    order.spec_json = json.dumps(spec)
    await db.commit()
    return {
        'order_id': order_id,
        'floor': pricing['floor'],
        'wholesale': pricing['wholesale'],
        'retail': pricing['retail'],
        'masterLaborTotal': pricing['masterLaborTotal'],
        'entry_hash': entry.entry_hash,
    }


@router.post('/aiml/negotiator/evaluate')
async def negotiator_evaluate(payload: dict, db: AsyncSession = Depends(get_db)):
    craft_id = str(payload.get('craftId') or payload.get('craft_id') or 'demo')
    order_id = str(payload.get('orderId') or payload.get('order_id') or f'agent-{craft_id}')
    text = str(payload.get('offerText') or payload.get('text') or '')
    if not text.strip():
        raise HTTPException(422, 'offerText is required')

    pricing_input = payload.get('pricingInputs')
    if isinstance(pricing_input, dict):
        pricing = _pricing_values(pricing_input)
        floor = pricing['floor']
        wholesale = pricing['wholesale']
    else:
        pricing = None
        try:
            floor = int(payload.get('lockedFloor') or payload.get('floor') or 0)
            wholesale = int(
                payload.get('recommendedWholesale')
                or payload.get('wholesale')
                or max(floor, 1)
            )
        except (TypeError, ValueError) as exc:
            raise HTTPException(422, 'lockedFloor and recommendedWholesale must be integers') from exc
    if floor <= 0 or wholesale < floor:
        raise HTTPException(422, 'A positive floor and wholesale price at or above the floor are required')

    preset = str(payload.get('preset') or '').lower()
    try:
        default_quantity = int(payload.get('defaultOrderQty') or payload.get('quantity') or 20)
        current_quantity = int(payload.get('currentQuantity') or default_quantity)
        current_deadline = int(payload.get('currentDeadlineDays') or 14)
    except (TypeError, ValueError) as exc:
        raise HTTPException(422, 'Negotiation quantities and deadlines must be integers') from exc
    quantity = _parse_quantity(text, default_quantity)
    has_text_quantity = re.search(
        r'\d+\s*(?:units?|pcs|pieces?|sets?|dupattas?|bags?|urlis?)', text, re.I
    )
    if preset == 'realistic':
        quantity = int(
            payload.get('realisticQuantity')
            or (45 if craft_id == 'channapatna-toys' else 20)
        )
    elif preset == 'custom-dye':
        quantity = current_quantity
    deadline = _parse_days(text)
    if preset == 'realistic' and not has_text_quantity:
        deadline = 14
    if preset == 'custom-dye':
        deadline = max(14, current_deadline)
    if not 1 <= quantity <= 100_000 or not 1 <= deadline <= 365:
        raise HTTPException(422, 'Offer quantity or deadline is outside supported limits')

    offered = _parse_rupee(text)
    refuses_advance = bool(re.search(r'no advance|without advance|zero advance|0% advance', text, re.I))
    custom = preset == 'custom-dye' or bool(
        re.search(r'custom dye|variation|defect|uniform|consistent|shade', text, re.I)
    )
    is_lowball = (
        preset == 'lowball'
        or refuses_advance
        or (offered is not None and offered < floor)
    )
    unit_price = wholesale if is_lowball or offered is None or offered < floor else offered
    if is_lowball:
        next_state = 'LOWBALL_BLOCKED'
        action_tag = 'Floor Guardrail Active'
        reply = f'Offer declined. Verified floor is INR {floor} per unit; fair wholesale is INR {wholesale}.'
    elif custom:
        next_state = 'SWARM_QUOTED'
        action_tag = 'GI Variance Policy'
        reply = 'Custom or variable craft terms require leader acceptance of the handmade variance clause before dispatch.'
    else:
        next_state = 'SWARM_QUOTED'
        action_tag = 'Wholesale Quote Ready'
        reply = f'Quote confirmed at INR {unit_price} per unit for {quantity} units.'
    total = quantity * unit_price
    try:
        advance_percent = int(payload.get('advancePercent', 30))
        maker_share = float(payload.get('makerProceedsShare', 100))
    except (TypeError, ValueError) as exc:
        raise HTTPException(422, 'Advance and maker share must be numeric percentages') from exc
    if not 0 <= advance_percent <= 100 or not 0 <= maker_share <= 100:
        raise HTTPException(422, 'Advance and maker share percentages must be between 0 and 100')
    advance = math.floor(total * advance_percent / 100 + 0.5)

    members = (
        await db.execute(
            select(Member).where(Member.active == True).order_by(Member.id)
        )
    ).scalars().all()
    if not members:
        raise HTTPException(409, 'No active SHG members are available for cluster allocation')
    try:
        allocations = distribute_capacity(
            quantity,
            [{'id': member.id, 'capacity_qty': member.capacity_qty} for member in members],
        )
    except ValueError as exc:
        raise HTTPException(409, str(exc)) from exc
    members_by_id = {member.id: member for member in members}
    cluster_split = [
        {
            'memberId': allocation['member_id'],
            'householdName': members_by_id[allocation['member_id']].name,
            'distance': 'Cluster Node',
            'units': allocation['quantity'],
            'makerQrId': f'SUTRA-{craft_id[:3].upper()}-{index + 1:02d}',
            'sharePercent': math.floor(allocation['quantity'] / quantity * 100 + 0.5),
            'payoutInr': math.floor(
                allocation['quantity'] * unit_price * maker_share / 100 + 0.5
            ),
            'isPrimary': index == 0,
            'capacityQty': members_by_id[allocation['member_id']].capacity_qty,
        }
        for index, allocation in enumerate(allocations)
    ]

    order = await _ensure_order(db, order_id, craft_id)
    model_result = await _llm_context(
        'Review this dealer offer for ambiguity and custom/advance terms. '
        'Do not calculate or change prices; deterministic floor and capacity rules decide. '
        f'Dealer message: {text}'
    )
    model_status, model_summary = _model_summary(model_result)
    order.product_type = craft_id
    order.quantity = quantity
    order.buyer_offer_paise = total * 100
    order.true_floor_paise = floor * quantity * 100
    order.status = 'NEGOTIATION_BLOCKED' if is_lowball else 'QUOTE_READY'
    spec = json.loads(order.spec_json or '{}')
    if pricing:
        spec['pricing_oracle'] = {**pricing, 'order_id': order_id, 'craft_id': craft_id}
    spec['dealer_negotiation'] = {
        'craft_id': craft_id,
        'offer_text': text,
        'state': next_state,
        'unit_price_inr': unit_price,
        'quantity': quantity,
        'deadline_days': deadline,
        'advance_percent': advance_percent,
        'variance_required': custom,
        'variance_accepted': False,
        'model_status': model_status,
        'model_summary': model_summary,
    }
    spec['swarm_plan'] = {
        'quantity': quantity,
        'unit_price_inr': unit_price,
        'maker_proceeds_share': maker_share,
        'advance_percent': advance_percent,
        'allocations': cluster_split,
    }
    order.spec_json = json.dumps(spec)
    entry = await append_entry(
        db,
        order_id=order.id,
        entry_type='DEALER_NEGOTIATION',
        amount_paise=total * 100,
        description=f'{action_tag}: {text[:500]}',
    )
    await db.commit()
    return {
        'order_id': order_id,
        'nextState': next_state,
        'actionTag': action_tag,
        'isLowball': is_lowball,
        'replyText': reply,
        'proposal': {
            'unitPrice': unit_price,
            'quantity': quantity,
            'deadlineDays': deadline,
            'advancePercent': advance_percent,
            'advanceAmount': advance,
            'totalValue': total,
            'clusterSplit': cluster_split,
            'varianceAccepted': False,
            'dealerNote': text[:90],
        },
        'entry_hash': entry.entry_hash,
        'model_status': model_status,
        'model_summary': model_summary,
    }


def _parse_bool(value, default: bool) -> bool:
    if value is None or value == '':
        return default
    if isinstance(value, bool):
        return value
    return str(value).strip().lower() in {'1', 'true', 'yes', 'on'}


def _parse_reference_box(form) -> tuple[float, float, float, float] | None:
    keys = ('referenceBoxLeft', 'referenceBoxTop', 'referenceBoxWidth', 'referenceBoxHeight')
    values = [form.get(key) for key in keys]
    if all(value is None or value == '' for value in values):
        return None
    try:
        left, top, width, height = (float(value) for value in values)
    except (TypeError, ValueError) as exc:
        raise HTTPException(422, 'Invalid banknote reference guide coordinates') from exc
    if (
        min(left, top, width, height) < 0
        or width <= 0
        or height <= 0
        or left + width > 100
        or top + height > 100
    ):
        raise HTTPException(422, 'Banknote reference guide must be inside the image')
    return left, top, width, height


def _serialize_norm_result(mode: str, result: dict) -> dict:
    return {
        'mode': mode,
        'raw_url': result['raw_url'],
        'normalized_url': result['normalized_url'],
        'width': result['width'],
        'height': result['height'],
        'white_balance_applied': result['white_balance_applied'],
        'clahe_applied': result['clahe_applied'],
        'isolation_applied': result['isolation_applied'],
        'clahe_clip_limit': result['clahe_clip_limit'],
        'color_temp_shift_k': result['color_temp_shift_k'],
        'contrast_gain_pct': result['contrast_gain_pct'],
        'foreground_pct': result['foreground_pct'],
        'scale_calibration': result['scale_calibration'],
        'color_reference': result['color_reference'],
        'reference_denomination': result['reference_denomination'],
        'calibration_confidence': result['calibration_confidence'],
        'reference_box': result['reference_box'],
        'processing_ms': result['processing_ms'],
    }


@router.post('/aiml/vision/calibrate')
async def vision_calibrate(request: Request, db: AsyncSession = Depends(get_db)):
    image_uploaded = False
    if 'multipart/form-data' in request.headers.get('content-type', ''):
        form = await request.form()
        file = form.get('file')
        mode = str(form.get('mode') or 'opencv')
        craft_id = str(form.get('craftId') or form.get('craft_id') or 'unknown')
        clahe_clip = float(form.get('claheClip') or 2.0)
        apply_wb = _parse_bool(form.get('whiteBalance'), mode != 'raw')
        reference_box = _parse_reference_box(form)
        reference_denomination = str(form.get('referenceDenomination') or '').strip() or None
        if not isinstance(file, UploadFile):
            raise HTTPException(422, 'An image file is required')
        image_bytes = await file.read(10 * 1024 * 1024 + 1)
        if not image_bytes:
            raise HTTPException(422, 'The uploaded image is empty')
        if len(image_bytes) > 10 * 1024 * 1024:
            raise HTTPException(413, 'Image exceeds the 10 MB upload limit')
        try:
            result = normalize_product_photo(
                image_bytes,
                mode=mode,
                subdir='orchestration',
                apply_white_balance=apply_wb,
                clahe_clip=clahe_clip,
                color_reference='inr_banknote',
                reference_box=reference_box,
                reference_denomination=reference_denomination,
            )
        except (
            UnidentifiedImageError,
            Image.DecompressionBombError,
            OSError,
            ValueError,
            cv2.error,
        ) as exc:
            raise HTTPException(422, f'Unable to process image: {exc}') from exc
        image_uploaded = True
        payload = {
            'craftId': craft_id,
            'filename': file.filename,
            **_serialize_norm_result(mode, result),
        }
    else:
        payload = await request.json()
        if not isinstance(payload, dict):
            raise HTTPException(422, 'Calibration payload must be a JSON object')
        mode = str(payload.get('mode') or 'opencv')

    order = await _ensure_order(db)
    spec = json.loads(order.spec_json or '{}')
    spec['vision_calibration'] = payload
    order.spec_json = json.dumps(spec)
    entry = await append_entry(
        db,
        order_id=order.id,
        entry_type='VISION_CALIBRATION',
        amount_paise=0,
        description=f'Vision calibration mode: {payload.get("mode", "opencv")}',
    )
    await db.commit()
    return {
        'accepted': True,
        'mode': mode,
        'status': 'NORMALIZED' if image_uploaded else 'CALIBRATED',
        'entry_hash': entry.entry_hash,
        **{
            key: value
            for key, value in payload.items()
            if key not in {'mode', 'craftId', 'filename'}
        },
    }


@router.post('/aiml/vision/calibrate-all')
async def vision_calibrate_all(request: Request, db: AsyncSession = Depends(get_db)):
    if 'multipart/form-data' not in request.headers.get('content-type', ''):
        raise HTTPException(422, 'Multipart form data with image file is required')
    form = await request.form()
    file = form.get('file')
    craft_id = str(form.get('craftId') or form.get('craft_id') or 'unknown')
    clahe_clip = float(form.get('claheClip') or 2.0)
    apply_wb = _parse_bool(form.get('whiteBalance'), True)
    reference_box = _parse_reference_box(form)
    reference_denomination = str(form.get('referenceDenomination') or '').strip() or None
    if not isinstance(file, UploadFile):
        raise HTTPException(422, 'An image file is required')
    image_bytes = await file.read(10 * 1024 * 1024 + 1)
    if not image_bytes:
        raise HTTPException(422, 'The uploaded image is empty')
    if len(image_bytes) > 10 * 1024 * 1024:
        raise HTTPException(413, 'Image exceeds the 10 MB upload limit')

    results = {}
    try:
        for mode in ('raw', 'opencv', 'isolate'):
            res = normalize_product_photo(
                image_bytes,
                mode=mode,
                subdir='orchestration',
                apply_white_balance=(apply_wb and mode != 'raw'),
                clahe_clip=clahe_clip,
                color_reference='inr_banknote',
                reference_box=reference_box,
                reference_denomination=reference_denomination,
            )
            results[mode] = _serialize_norm_result(mode, res)
    except (
        UnidentifiedImageError,
        Image.DecompressionBombError,
        OSError,
        ValueError,
        cv2.error,
    ) as exc:
        raise HTTPException(422, f'Unable to process image: {exc}') from exc

    order = await _ensure_order(db)
    spec = json.loads(order.spec_json or '{}')
    spec['vision_calibration_all'] = {
        'craftId': craft_id,
        'filename': file.filename,
        'results': results,
    }
    order.spec_json = json.dumps(spec)
    entry = await append_entry(
        db,
        order_id=order.id,
        entry_type='VISION_CALIBRATION',
        amount_paise=0,
        description=f'3-parameter vision normalization ({file.filename or "craft-image"})',
    )
    await db.commit()
    return {
        'accepted': True,
        'status': 'NORMALIZED',
        'craft_id': craft_id,
        'filename': file.filename,
        'width': results['raw']['width'],
        'height': results['raw']['height'],
        'entry_hash': entry.entry_hash,
        'results': results,
    }


@router.post('/pwa/voice/classify')
async def classify_pwa_voice(payload: dict):
    text = str(payload.get('text') or '')
    return await classify_text_language_ai(text)


@router.post('/pwa/voice/transcribe')
async def transcribe_pwa_voice(request: Request):
    if 'multipart/form-data' not in request.headers.get('content-type', ''):
        payload = await request.json()
        text = str(payload.get('text') or '')
        classified = await classify_text_language_ai(text)
        return {'transcript': text, **classified}
    form = await request.form()
    file = form.get('file')
    hint_language = str(form.get('hintLanguage') or '').strip() or None
    if not isinstance(file, UploadFile):
        raise HTTPException(422, 'An audio file is required')
    audio_bytes = await file.read(15 * 1024 * 1024 + 1)
    if not audio_bytes:
        raise HTTPException(422, 'The uploaded audio file is empty')
    if len(audio_bytes) > 15 * 1024 * 1024:
        raise HTTPException(413, 'Audio file exceeds 15 MB limit')
    _, audio_url = save_upload(audio_bytes, file.filename or 'voice.webm', 'voice')
    mime = file.content_type or 'audio/webm'
    res = await transcribe_and_classify(audio_bytes, mime_type=mime, hint_language=hint_language)
    return {**res, 'audio_url': audio_url}


@router.post('/pwa/orders/lock')
async def pwa_lock_order(payload: dict, db: AsyncSession = Depends(get_db)):
    order_id = str(payload.get('orderId') or payload.get('order_id') or 'ORD-2026-500')
    product = str(payload.get('product') or 'Cotton Tote Bag')
    quantity = max(1, int(payload.get('quantity') or 500))
    unit_price_paise = max(100, int(payload.get('unitPricePaise') or 7900))
    buyer_offer_paise = max(0, int(payload.get('buyerOfferPaise') or unit_price_paise * quantity))
    deadline_days = max(1, int(payload.get('deadlineDays') or 10))
    allocations = payload.get('allocations') or []

    order = await _ensure_pwa_order_and_members(db, order_id)
    order.product_type = product
    order.quantity = quantity
    order.buyer_offer_paise = buyer_offer_paise
    order.true_floor_paise = unit_price_paise * quantity
    order.unit_wage_paise = 3400
    order.status = 'ALLOCATED'

    spec = json.loads(order.spec_json or '{}')
    spec['deadline_days'] = deadline_days
    spec['selected_offer_id'] = payload.get('selectedOfferId') or 'A'
    order.spec_json = json.dumps(spec)

    if allocations:
        existing = {
            a.member_id: a
            for a in (await db.execute(select(Assignment).where(Assignment.order_id == order.id))).scalars().all()
        }
        for row in allocations:
            mid = str(row.get('memberId') or '')
            qty = max(0, int(row.get('assignedBags') or 0))
            cloth = max(0, round(float(row.get('clothMeters') or qty * 0.4)))
            if mid in existing:
                existing[mid].quantity = qty
                existing[mid].cloth_meters = cloth
                existing[mid].piece_rate_paise = int(row.get('pieceRatePaise') or 3400)
            elif mid:
                db.add(Assignment(
                    order_id=order.id,
                    member_id=mid,
                    quantity=qty,
                    piece_rate_paise=int(row.get('pieceRatePaise') or 3400),
                    cloth_meters=cloth,
                ))

    entry = await append_entry(
        db,
        order_id=order.id,
        entry_type='ORDER_LOCKED',
        amount_paise=unit_price_paise * quantity,
        description=f'Order {order.id} locked ({quantity} pcs @ INR {unit_price_paise / 100:.2f}/pc, {deadline_days}d)',
    )
    await db.commit()
    return {'order_id': order.id, 'status': order.status, 'quantity': quantity, 'entry_hash': entry.entry_hash}


@router.post('/pwa/rescue/report-shortfall')
async def pwa_report_shortfall(payload: dict, db: AsyncSession = Depends(get_db)):
    order_id = str(payload.get('orderId') or payload.get('order_id') or 'demo-500-tote')
    if order_id in {'ORD-2026-500', 'demo-500-tote'}:
        await _ensure_pwa_order_and_members(db, order_id)
    member_id = str(payload.get('memberId') or payload.get('member_id') or '')
    deliverable = int(payload.get('deliverableBags') or payload.get('deliverable_bags') or 0)
    unused_cloth = float(payload.get('unusedClothMeters') or payload.get('unused_cloth_meters') or 0)
    reason = str(payload.get('reason') or '')
    assignment = (
        await db.execute(select(Assignment).where(
            Assignment.order_id == order_id,
            Assignment.member_id == member_id,
        ))
    ).scalar_one_or_none()
    if not assignment:
        raise HTTPException(404, 'Member assignment not found')
    if deliverable < 0 or deliverable > assignment.quantity:
        raise HTTPException(422, 'Deliverable bags are outside the assigned quantity')
    deficit = max(0, assignment.quantity - deliverable)
    rescue = Rescue(
        order_id=order_id,
        source_member_id=member_id,
        deficit_qty=deficit,
        spare_cloth_meters=unused_cloth,
        state='ACTIVE' if deficit > 0 else 'APPLIED',
        offers_json=json.dumps({'reason': reason, 'deliverable': deliverable}),
    )
    db.add(rescue)
    await db.flush()
    await append_entry(
        db,
        order_id=order_id,
        member_id=member_id,
        entry_type='ADJUSTMENT',
        amount_paise=0,
        description=f'Rescue shortfall: deliverable={deliverable}, deficit={deficit}, cloth_meters={unused_cloth}',
        voice_transcript=reason,
    )
    await db.commit()
    return {
        'rescue_id': rescue.id,
        'order_id': order_id,
        'deficit_qty': deficit,
        'state': rescue.state,
    }


@router.post('/pwa/rescue/approve')
async def pwa_approve_rescue(payload: dict, db: AsyncSession = Depends(get_db)):
    rescue_id = int(payload.get('rescueId') or payload.get('rescue_id') or 0)
    order_id = str(payload.get('orderId') or payload.get('order_id') or 'demo-500-tote')
    rescue = await db.get(Rescue, rescue_id) if rescue_id else None
    if not rescue:
        rescue = (
            await db.execute(
                select(Rescue).where(Rescue.order_id == order_id).order_by(Rescue.id.desc()).limit(1)
            )
        ).scalar_one_or_none()
    if not rescue:
        raise HTTPException(404, 'Rescue not found')

    peer_allocations = payload.get('peerAllocations') or payload.get('peer_allocations') or []
    if peer_allocations:
        offers = json.loads(rescue.offers_json or '{}')
        source_deliverable = payload.get('sourceDeliverableBags')
        if source_deliverable is not None:
            source_assignment = (
                await db.execute(
                    select(Assignment).where(
                        Assignment.order_id == rescue.order_id,
                        Assignment.member_id == rescue.source_member_id,
                    )
                )
            ).scalar_one_or_none()
            if source_assignment:
                source_assignment.quantity = max(0, int(source_deliverable))
                source_assignment.cloth_meters = max(
                    0, source_assignment.cloth_meters - round(rescue.spare_cloth_meters)
                )
        total_taken = 0
        for peer in peer_allocations:
            pid = str(peer.get('memberId') or '')
            extra = max(0, int(peer.get('extraBags') or 0))
            cloth_delta = max(0, round(float(peer.get('clothMeters') or extra * 0.4)))
            if pid and extra > 0:
                total_taken += extra
                offers[pid] = extra
                assignment = (
                    await db.execute(
                        select(Assignment).where(
                            Assignment.order_id == rescue.order_id,
                            Assignment.member_id == pid,
                        )
                    )
                ).scalar_one_or_none()
                if assignment:
                    assignment.quantity += extra
                    assignment.cloth_meters += cloth_delta
        rescue.offers_json = json.dumps(offers)
        rescue.deficit_qty = max(0, rescue.deficit_qty - total_taken)

    if rescue.deficit_qty > 0:
        raise HTTPException(409, 'Rescue deficit must be resolved before approval')
    rescue.state = 'APPLIED'
    entry = await append_entry(
        db,
        order_id=rescue.order_id,
        member_id=rescue.source_member_id,
        entry_type='RESCUE_APPLIED',
        amount_paise=0,
        description=f'1-Tap Rescue applied for {rescue.source_member_id} (rescue #{rescue.id})',
    )
    await db.commit()
    return {'rescue_id': rescue.id, 'state': rescue.state, 'entry_hash': entry.entry_hash}


@router.post('/pwa/qa/sample')
async def pwa_submit_qa_sample(request: Request, db: AsyncSession = Depends(get_db)):
    if 'multipart/form-data' not in request.headers.get('content-type', ''):
        raise HTTPException(422, 'Multipart form data with photo file is required')
    form = await request.form()
    order_id = str(form.get('orderId') or form.get('order_id') or 'ORD-2026-500')
    member_id = str(form.get('memberId') or form.get('member_id') or 'kavya')
    locale = str(form.get('locale') or 'hi-IN')
    file = form.get('file')
    if not isinstance(file, UploadFile):
        raise HTTPException(422, 'Sample photo file is required')
    image_bytes = await file.read(10 * 1024 * 1024 + 1)
    if not image_bytes:
        raise HTTPException(422, 'Sample photo file is empty')
    if len(image_bytes) > 10 * 1024 * 1024:
        raise HTTPException(413, 'Sample photo exceeds 10 MB limit')

    order = await _ensure_pwa_order_and_members(db, order_id)
    spec = json.loads(order.spec_json or '{}')
    golden_url = spec.get('golden_normalized_url') or _ensure_default_golden_image()
    if not spec.get('golden_normalized_url'):
        spec['golden_normalized_url'] = golden_url
        order.spec_json = json.dumps(spec)

    try:
        normalized = normalize_product_photo(
            image_bytes, mode='opencv', subdir='qa', apply_white_balance=True
        )
    except (
        UnidentifiedImageError,
        Image.DecompressionBombError,
        OSError,
        ValueError,
        cv2.error,
    ) as exc:
        raise HTTPException(422, f'Unable to process sample photo: {exc}') from exc

    golden = Image.open(url_to_path(golden_url)).convert('RGB')
    scoring = await score_and_feedback(golden, normalized['image'], locale=locale)
    comparison_url = render_qa_comparison_image(golden, normalized['image'], scoring['similarity'])
    similarity_pct = round(scoring['similarity'] * 100)
    status = 'PASS' if scoring['similarity'] >= 0.90 else ('REWORK_RECOMMENDED' if scoring['similarity'] >= 0.78 else 'FAIL_REWORK')

    item = QASample(
        order_id=order_id,
        member_id=member_id,
        photo_url=normalized['normalized_url'],
        raw_url=normalized['raw_url'],
        normalized_url=normalized['normalized_url'],
        comparison_url=comparison_url,
        hindi_feedback=scoring['feedback'],
        quantity=2,
        similarity=scoring['similarity'],
        status='PENDING',
    )
    db.add(item)
    await db.commit()
    return {
        'qa_id': item.id,
        'member_id': member_id,
        'raw_url': item.raw_url,
        'normalized_url': item.normalized_url,
        'comparison_url': item.comparison_url,
        'similarity_score': item.similarity,
        'similarity_pct': similarity_pct,
        'status': status,
        'feedback': scoring['feedback'],
    }


@router.post('/pwa/qa/verdict')
async def pwa_qa_verdict(payload: dict, db: AsyncSession = Depends(get_db)):
    order_id = str(payload.get('orderId') or payload.get('order_id') or 'demo-500-tote')
    if order_id in {'ORD-2026-500', 'demo-500-tote'}:
        await _ensure_pwa_order_and_members(db, order_id)
    member_id = str(payload.get('memberId') or payload.get('member_id') or '')
    verdict = str(payload.get('verdict') or '').upper()
    if verdict not in {'APPROVE', 'REQUEST_REWORK'}:
        raise HTTPException(422, 'verdict must be APPROVE or REQUEST_REWORK')
    assignment = (
        await db.execute(select(Assignment).where(
            Assignment.order_id == order_id,
            Assignment.member_id == member_id,
        ))
    ).scalar_one_or_none()
    if not assignment:
        raise HTTPException(404, 'Member assignment not found')
    status = 'APPROVED' if verdict == 'APPROVE' else 'REWORK_RECOMMENDED'
    item = QASample(
        order_id=order_id,
        member_id=member_id,
        photo_url='',
        quantity=2,
        similarity=0.94 if verdict == 'APPROVE' else 0.78,
        status=status,
        hindi_feedback='PWA Day-2 QA verdict recorded.',
    )
    db.add(item)
    await db.flush()
    if verdict == 'REQUEST_REWORK':
        fixer_id = str(payload.get('fixerId') or payload.get('fixer_id') or '')
        if not fixer_id:
            raise HTTPException(422, 'fixerId required for rework')
        rework_paise = int(payload.get('fixerCreditPaise') or 2040)
        await append_entry(
            db,
            order_id=order_id,
            member_id=fixer_id,
            entry_type='REWORK_CREDIT',
            amount_paise=rework_paise,
            description=f'30% rework credit assigned from {member_id} to {fixer_id}',
        )
    await append_entry(
        db,
        order_id=order_id,
        member_id=member_id,
        entry_type='QA_VERDICT',
        amount_paise=0,
        description=f'Day-2 QA verdict: {verdict}',
    )
    await db.commit()
    return {'qa_id': item.id, 'status': status}


@router.post('/pwa/ledger/expense')
async def pwa_ledger_expense(request: Request, db: AsyncSession = Depends(get_db)):
    raw_url = normalized_url = None
    ocr = {}
    if 'multipart/form-data' in request.headers.get('content-type', ''):
        form = await request.form()
        order_id = str(form.get('orderId') or form.get('order_id') or 'ORD-2026-500')
        category = str(form.get('category') or 'material')
        vendor = str(form.get('vendor') or '').strip()
        item_name = str(form.get('item') or '').strip()
        amount_inr = float(form.get('amountRupees') or form.get('amount_inr') or 0)
        norm_inr = float(form.get('expectedNormRupees') or 11000)
        file = form.get('file')
        if isinstance(file, UploadFile) and file.filename:
            image_bytes = await file.read(10 * 1024 * 1024 + 1)
            if not image_bytes:
                raise HTTPException(422, 'Uploaded bill image is empty')
            if len(image_bytes) > 10 * 1024 * 1024:
                raise HTTPException(413, 'Bill image exceeds 10 MB limit')
            try:
                normalized = normalize_receipt_photo(image_bytes)
            except (
                UnidentifiedImageError,
                Image.DecompressionBombError,
                OSError,
                ValueError,
                cv2.error,
            ) as exc:
                raise HTTPException(422, f'Unable to scan receipt image: {exc}') from exc
            raw_url = normalized['raw_url']
            normalized_url = normalized['normalized_url']
            ocr = await extract_receipt(image_bytes, file.content_type or 'image/jpeg')
    else:
        payload = await request.json()
        order_id = str(payload.get('orderId') or payload.get('order_id') or 'ORD-2026-500')
        category = str(payload.get('category') or 'material')
        vendor = str(payload.get('vendor') or '').strip()
        item_name = str(payload.get('item') or '').strip()
        amount_inr = float(payload.get('amountRupees') or payload.get('amount_inr') or 0)
        norm_inr = float(payload.get('expectedNormRupees') or 11000)

    await _ensure_pwa_order_and_members(db, order_id)
    billed_paise = round(amount_inr * 100) if amount_inr > 0 else int(ocr.get('total_amount_paise') or 1950000)
    expected_norm_paise = max(100, round(norm_inr * 100))
    resolved_vendor = vendor or str(ocr.get('vendor_name') or 'Local Mandi Cash Bill')
    resolved_item = item_name or str(ocr.get('item_name') or 'Unbleached Cotton Canvas (200m + trims)')

    audit = variance(billed_paise, expected_norm_paise) if category.lower() == 'material' else {
        'variance_pct': 0.0,
        'variance_status': 'OK',
    }
    entry = await append_entry(
        db,
        order_id=order_id,
        entry_type='MATERIAL_EXPENSE',
        amount_paise=-abs(billed_paise),
        description=f'{resolved_vendor} · {resolved_item}',
        variance_status=audit['variance_status'],
        variance_pct=audit['variance_pct'],
        receipt_raw_url=raw_url,
        receipt_normalized_url=normalized_url,
    )
    await db.commit()
    return {
        'entry_id': entry.id,
        'entry_hash': entry.entry_hash,
        'vendor': resolved_vendor,
        'item': resolved_item,
        'billed_paise': abs(billed_paise),
        'expected_norm_paise': expected_norm_paise,
        'variance_paise': abs(billed_paise) - expected_norm_paise,
        'variance_pct': round(audit['variance_pct']),
        'variance_status': audit['variance_status'],
        'raw_url': raw_url,
        'normalized_url': normalized_url,
    }


@router.post('/pwa/ledger/entry')
async def pwa_ledger_entry(payload: dict, db: AsyncSession = Depends(get_db)):
    order_id = str(payload.get('orderId') or payload.get('order_id') or 'demo-500-tote')
    if order_id in {'ORD-2026-500', 'demo-500-tote'}:
        await _ensure_pwa_order_and_members(db, order_id)
    entry_type = str(payload.get('entryType') or payload.get('entry_type') or 'ADJUSTMENT')
    if entry_type not in {'MATERIAL_EXPENSE', 'ADJUSTMENT'}:
        raise HTTPException(422, 'entryType must be MATERIAL_EXPENSE or ADJUSTMENT')
    amount_paise = int(payload.get('amountPaise') or payload.get('amount_paise') or 0)
    description = str(payload.get('description') or '').strip()
    voice_transcript = str(payload.get('voiceTranscript') or payload.get('voice_transcript') or '').strip()
    if not description:
        raise HTTPException(422, 'description is required')
    if entry_type == 'ADJUSTMENT' and not voice_transcript:
        raise HTTPException(422, 'voiceTranscript is required for an adjustment')
    parent_entry_id = payload.get('parentEntryId') or payload.get('parent_entry_id')
    entry = await append_entry(
        db,
        order_id=order_id,
        entry_type=entry_type,
        amount_paise=amount_paise,
        description=description,
        parent_entry_id=int(parent_entry_id) if parent_entry_id is not None else None,
        voice_transcript=voice_transcript or None,
    )
    await db.commit()
    return {'entry_id': entry.id, 'entry_hash': entry.entry_hash}


@router.get('/pwa/state/{order_id}')
async def pwa_state(order_id: str, db: AsyncSession = Depends(get_db)):
    order = await _ensure_pwa_order_and_members(db, order_id)
    assignments = (
        await db.execute(select(Assignment).where(Assignment.order_id == order.id))
    ).scalars().all()
    rescues = (
        await db.execute(select(Rescue).where(Rescue.order_id == order.id).order_by(Rescue.id.desc()).limit(1))
    ).scalars().all()
    samples = (
        await db.execute(select(QASample).where(QASample.order_id == order.id).order_by(QASample.id.desc()).limit(10))
    ).scalars().all()
    ledger = (
        await db.execute(select(LedgerEntry).where(LedgerEntry.order_id == order.id).order_by(LedgerEntry.id))
    ).scalars().all()
    batch = (
        await db.execute(select(PayoutBatch).where(PayoutBatch.order_id == order.id).order_by(PayoutBatch.id.desc()).limit(1))
    ).scalars().first()
    return {
        'order': {
            'id': order.id,
            'product_type': order.product_type,
            'quantity': order.quantity,
            'status': order.status,
            'buyer_offer_paise': order.buyer_offer_paise,
            'true_floor_paise': order.true_floor_paise,
        },
        'assignments': [
            {
                'member_id': a.member_id,
                'quantity': a.quantity,
                'piece_rate_paise': a.piece_rate_paise,
                'cloth_meters': a.cloth_meters,
            }
            for a in assignments
        ],
        'latest_rescue': (
            {
                'id': rescues[0].id,
                'source_member_id': rescues[0].source_member_id,
                'deficit_qty': rescues[0].deficit_qty,
                'state': rescues[0].state,
            }
            if rescues
            else None
        ),
        'qa_samples': [
            {
                'id': s.id,
                'member_id': s.member_id,
                'similarity': s.similarity,
                'status': s.status,
                'normalized_url': s.normalized_url,
                'comparison_url': s.comparison_url,
            }
            for s in samples
        ],
        'ledger_count': len(ledger),
        'payout_batch': {'id': batch.id, 'status': batch.status} if batch else None,
    }


@router.get('/db/crafts')
async def db_crafts(db: AsyncSession = Depends(get_db)):
    members = (await db.execute(select(Member).where(Member.active == True).order_by(Member.id))).scalars().all()
    return [{'id': member.id, 'name': member.name, 'capacity_qty': member.capacity_qty} for member in members]


@router.get('/db/shg/{cluster_id}/ledger')
async def db_cluster_ledger(cluster_id: str, db: AsyncSession = Depends(get_db)):
    order = await db.get(Order, cluster_id)
    members = (
        await db.execute(select(Member).where(Member.active == True).order_by(Member.id))
    ).scalars().all()
    member_by_id = {member.id: member for member in members}
    ledger_entries = []
    allocations = []
    order_snapshot = None
    if order:
        ledger_entries = (
            await db.execute(
                select(LedgerEntry)
                .where(LedgerEntry.order_id == order.id)
                .order_by(LedgerEntry.id)
            )
        ).scalars().all()
        spec = json.loads(order.spec_json or '{}')
        plan = spec.get('swarm_plan') or {}
        negotiation = spec.get('dealer_negotiation') or {}
        unit_price = int(
            plan.get('unit_price_inr')
            or negotiation.get('unit_price_inr')
            or spec.get('locked_unit_price_inr')
            or 0
        )
        quantity = int(negotiation.get('quantity') or order.quantity)
        stored_advance_percent = negotiation.get(
            'advance_percent', plan.get('advance_percent', 30)
        )
        advance_percent = int(stored_advance_percent)
        stored_allocations = plan.get('allocations') or []
        if stored_allocations:
            allocations = [
                {
                    **allocation,
                    'memberId': allocation.get('memberId'),
                    'capacityQty': member_by_id.get(
                        allocation.get('memberId')
                    ).capacity_qty if allocation.get('memberId') in member_by_id else int(
                        allocation.get('capacityQty') or 0
                    ),
                }
                for allocation in stored_allocations
            ]
        else:
            persisted_assignments = (
                await db.execute(
                    select(Assignment)
                    .where(Assignment.order_id == order.id)
                    .order_by(Assignment.id)
                )
            ).scalars().all()
            allocations = [
                {
                    'memberId': assignment.member_id,
                    'householdName': member_by_id.get(assignment.member_id).name
                    if assignment.member_id in member_by_id
                    else assignment.member_id,
                    'distance': 'Cluster Node',
                    'units': assignment.quantity,
                    'makerQrId': f'ONDC-{assignment.member_id}',
                    'sharePercent': round(assignment.quantity * 100 / max(1, order.quantity), 1),
                    'payoutInr': assignment.quantity * assignment.piece_rate_paise // 100,
                    'isPrimary': index == 0,
                    'capacityQty': member_by_id.get(assignment.member_id).capacity_qty
                    if assignment.member_id in member_by_id
                    else 0,
                }
                for index, assignment in enumerate(persisted_assignments)
            ]
        proposal = None
        if negotiation:
            proposal = {
                'unitPrice': unit_price,
                'quantity': quantity,
                'deadlineDays': int(negotiation.get('deadline_days') or 14),
                'advancePercent': advance_percent,
                'advanceAmount': math.floor(
                    quantity * unit_price * advance_percent / 100 + 0.5
                ),
                'totalValue': quantity * unit_price,
                'clusterSplit': allocations,
                'varianceAccepted': bool(negotiation.get('variance_accepted', False)),
                'dealerNote': str(negotiation.get('offer_text') or '')[:90],
            }
        order_snapshot = {
            'order_id': order.id,
            'quantity': order.quantity,
            'unit_price_inr': unit_price,
            'status': order.status,
            'negotiation_state': negotiation.get('state'),
            'leader_decision': (
                'pending' if order.status == 'AWAITING_LEADER_APPROVAL'
                else 'approved' if order.status == 'CONTRACT_LOCKED'
                else 'countered' if order.status == 'COUNTERED'
                else 'none'
            ),
            'proposal': proposal,
            'model_status': negotiation.get('model_status'),
            'model_summary': negotiation.get('model_summary'),
            'allocations': allocations,
        }
    return {
        'cluster_id': cluster_id,
        'members': [{'id': m.id, 'name': m.name, 'capacity_qty': m.capacity_qty} for m in members],
        'order': order_snapshot,
        'ledger': [
            {'id': entry.id, 'entry_type': entry.entry_type, 'entry_hash': entry.entry_hash}
            for entry in ledger_entries
        ],
    }


@router.patch('/db/orders/{order_id}/escrow')
async def db_order_escrow(order_id: str, payload: dict, db: AsyncSession = Depends(get_db)):
    order = await db.get(Order, order_id)
    if not order:
        raise HTTPException(404, 'Order not found')
    spec = json.loads(order.spec_json or '{}')
    spec['escrow'] = payload
    order.spec_json = json.dumps(spec)
    if payload.get('escrowStatus'):
        order.status = str(payload['escrowStatus'])
    entry = await append_entry(
        db,
        order_id=order.id,
        entry_type='ESCROW_UPDATE',
        amount_paise=int(payload.get('advanceAmountInr') or 0) * 100,
        description=f"Escrow status: {payload.get('escrowStatus', 'UPDATED')}",
    )
    await db.commit()
    return {'order_id': order_id, 'escrow': payload, 'status': order.status, 'entry_hash': entry.entry_hash}

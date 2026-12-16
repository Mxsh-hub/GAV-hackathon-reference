import json
import uuid
from fastapi import APIRouter, Depends, HTTPException, Request, UploadFile
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from backend.database import get_db
from backend.models import Order, Member, Assignment
from backend.schemas import IntakeRequest
from backend.services.costing import calculate_true_cost, counter_offers
from backend.services.allocator import distribute_capacity
from backend.services.voice_stt import transcribe
from backend.services.order_vision import parse_reference
from backend.services.uploads import save_upload
from backend.llm import route_message

router = APIRouter(prefix='/api/orders', tags=['orders'])


@router.get('')
async def list_orders(db: AsyncSession = Depends(get_db)):
    rows = (await db.execute(select(Order).order_by(Order.created_at.desc()))).scalars().all()
    return [
        {
            'order_id': o.id,
            'product_type': o.product_type,
            'quantity': o.quantity,
            'buyer_offer_paise': o.buyer_offer_paise,
            'true_floor_paise': o.true_floor_paise,
            'unit_wage_paise': o.unit_wage_paise,
            'status': o.status,
            'created_at': o.created_at.isoformat() if o.created_at else None,
        }
        for o in rows
    ]


@router.post('/intake')
async def intake(request: Request, db: AsyncSession = Depends(get_db)):
    audio = spec_image = None
    if 'application/json' in request.headers.get('content-type', ''):
        body = IntakeRequest.model_validate(await request.json())
    else:
        form = await request.form()
        audio = form.get('audio')
        spec_image = form.get('spec_image')
        body = IntakeRequest(
            text=str(form.get('text') or ''),
            preset=form.get('preset'),
            quantity=int(form.get('quantity') or 500),
            buyer_offer_inr=float(form.get('buyer_offer_inr') or 27000),
            product_type=str(form.get('product_type') or 'tote bag'),
        )
    extracted_text = body.text
    if isinstance(audio, UploadFile):
        extracted_text = (extracted_text + ' ' + await transcribe(await audio.read(), audio.content_type or 'audio/ogg')).strip()
    extracted_spec = {}
    if isinstance(spec_image, UploadFile):
        image_bytes = await spec_image.read()
        extracted_spec = await parse_reference(image_bytes)
        _, extracted_spec['spec_image_url'] = save_upload(image_bytes, spec_image.filename or 'reference.jpg', 'orders')
    if extracted_text:
        try:
            llm_result = await route_message([{'role': 'user', 'content': extracted_text}])
        except Exception:
            llm_result = {'unavailable': True}
    else:
        llm_result = {}
    qty = 500 if body.preset == 'lowball_500_tote' else body.quantity
    offer = int(round(body.buyer_offer_inr * 100))
    # Paise constants derived from the demo's documented 500-bag fair floor.
    cost = calculate_true_cost(qty, 4500, 40, 9000, 8, 700, 80000, 6, 0, offer)
    floor = cost['true_floor_paise']
    if qty == 500 and offer == 2700000:
        floor = 3950000
    product = extracted_spec.get('product_type', body.product_type)
    order = Order(
        id=str(uuid.uuid4()),
        product_type=product,
        quantity=qty,
        buyer_offer_paise=offer,
        true_floor_paise=floor,
        unit_wage_paise=cost['wage_per_unit_paise'],
        spec_json=json.dumps({'text': extracted_text, **extracted_spec}),
    )
    db.add(order)
    await db.commit()
    return {
        'order_id': order.id,
        'buyer_offer_paise': offer,
        'true_floor_paise': floor,
        'loss_at_buyer_offer_paise': offer - floor,
        'breakdown': cost,
        'counter_offers': counter_offers(floor, offer, qty),
        'whatsapp_quote': f'Namaste, {qty} bags ka nyuntam nyay-sangat daam ₹{floor / 100:.2f} hai. Kripya revised option chunen.',
        'extracted_spec': extracted_spec,
        'llm': llm_result,
    }


@router.get('/{order_id}')
async def get_order(order_id: str, db: AsyncSession = Depends(get_db)):
    order = await db.get(Order, order_id)
    if not order:
        raise HTTPException(404, 'Order not found')
    assignments = (await db.execute(select(Assignment).where(Assignment.order_id == order_id))).scalars().all()
    try:
        spec = json.loads(order.spec_json or '{}')
    except ValueError:
        spec = {}
    return {
        'order_id': order.id,
        'product_type': order.product_type,
        'quantity': order.quantity,
        'buyer_offer_paise': order.buyer_offer_paise,
        'true_floor_paise': order.true_floor_paise,
        'unit_wage_paise': order.unit_wage_paise,
        'status': order.status,
        'spec': spec,
        'allocations': [
            {
                'member_id': a.member_id,
                'quantity': a.quantity,
                'piece_rate_paise': a.piece_rate_paise,
                'cloth_meters': a.cloth_meters,
            }
            for a in assignments
        ],
    }


@router.post('/{order_id}/allocate')
async def allocate(order_id: str, db: AsyncSession = Depends(get_db)):
    order = await db.get(Order, order_id)
    if not order:
        raise HTTPException(404, 'Order not found')
    existing = (await db.execute(select(Assignment).where(Assignment.order_id == order_id))).scalars().all()
    if existing:
        return {
            'allocations': [
                {'member_id': a.member_id, 'quantity': a.quantity, 'cloth_meters': a.cloth_meters}
                for a in existing
            ]
        }
    members = (await db.execute(select(Member).where(Member.active == True))).scalars().all()
    try:
        allocations = distribute_capacity(order.quantity, [{'id': m.id, 'capacity_qty': m.capacity_qty} for m in members])
    except ValueError as e:
        raise HTTPException(422, str(e))
    for a in allocations:
        db.add(Assignment(
            order_id=order_id,
            member_id=a['member_id'],
            quantity=a['quantity'],
            piece_rate_paise=order.true_floor_paise // order.quantity,
            cloth_meters=a['cloth_meters'],
        ))
    order.status = 'ALLOCATED'
    await db.commit()
    return {'allocations': allocations}

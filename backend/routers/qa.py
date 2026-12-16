import json
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from PIL import Image
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from backend.database import get_db
from backend.models import QASample, Order
from backend.schemas import QAVerdict
from backend.routers.ledger import append_entry
from backend.services.image_normalizer import normalize_product_photo, render_qa_comparison_image
from backend.services.uploads import url_to_path
from backend.services.qa_vision import score_and_feedback
from backend.services.payout import rework_split

router = APIRouter(prefix='/api/qa', tags=['quality'])


@router.post('/golden-sample')
async def golden(order_id: str = Form(...), file: UploadFile = File(...), db: AsyncSession = Depends(get_db)):
    order = await db.get(Order, order_id)
    if not order:
        raise HTTPException(404, 'Order not found')
    normalized = normalize_product_photo(await file.read())
    spec = json.loads(order.spec_json or '{}')
    spec['golden_normalized_url'] = normalized['normalized_url']
    spec['golden_raw_url'] = normalized['raw_url']
    order.spec_json = json.dumps(spec)
    await db.commit()
    return {
        'order_id': order_id,
        'raw_url': normalized['raw_url'],
        'normalized_url': normalized['normalized_url'],
        'status': 'SAVED',
    }


@router.get('/queue')
async def queue(db: AsyncSession = Depends(get_db)):
    rows = (await db.execute(select(QASample).where(QASample.status == 'PENDING'))).scalars().all()
    return [
        {
            'id': x.id,
            'order_id': x.order_id,
            'member_id': x.member_id,
            'photo_url': x.photo_url,
            'raw_url': x.raw_url,
            'normalized_url': x.normalized_url,
            'similarity': x.similarity,
            'comparison_url': x.comparison_url,
            'hindi_feedback': x.hindi_feedback,
            'quantity': x.quantity,
            'status': x.status,
        }
        for x in rows
    ]


@router.post('/submit-sample')
async def submit(
    order_id: str = Form(...),
    member_id: str = Form(...),
    quantity: int = Form(1),
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
):
    order = await db.get(Order, order_id)
    if not order:
        raise HTTPException(404, 'Order not found')
    spec = json.loads(order.spec_json or '{}')
    golden_url = spec.get('golden_normalized_url')
    if not golden_url:
        raise HTTPException(409, 'Golden sample must be uploaded first')
    normalized = normalize_product_photo(await file.read())
    golden = Image.open(url_to_path(golden_url)).convert('RGB')
    scoring = await score_and_feedback(golden, normalized['image'])
    comparison = render_qa_comparison_image(golden, normalized['image'], scoring['similarity'])
    status = 'PASS' if scoring['similarity'] >= 0.90 else ('REWORK_RECOMMENDED' if scoring['similarity'] >= 0.78 else 'FAIL_REWORK')
    item = QASample(
        order_id=order_id,
        member_id=member_id,
        photo_url=normalized['normalized_url'],
        raw_url=normalized['raw_url'],
        normalized_url=normalized['normalized_url'],
        comparison_url=comparison,
        hindi_feedback=scoring['feedback'],
        quantity=max(1, quantity),
        similarity=scoring['similarity'],
        status='PENDING',
    )
    db.add(item)
    await db.commit()
    return {
        'qa_id': item.id,
        'raw_url': item.raw_url,
        'normalized_url': item.normalized_url,
        'comparison_url': comparison,
        'similarity_score': item.similarity,
        'status': status,
        'hindi_feedback': item.hindi_feedback,
    }


@router.post('/{qa_id}/verdict')
async def verdict(qa_id: int, body: QAVerdict, db: AsyncSession = Depends(get_db)):
    item = await db.get(QASample, qa_id)
    if not item:
        raise HTTPException(404, 'QA sample not found')
    extra: dict = {}
    if body.verdict == 'REQUEST_REWORK':
        if not body.rework_fixer_id:
            raise HTTPException(422, 'rework_fixer_id required')
        order = await db.get(Order, item.order_id)
        if not order:
            raise HTTPException(404, 'Order not found')
        total_wage = order.unit_wage_paise * item.quantity
        maker, fixer = rework_split(total_wage)
        await append_entry(
            db,
            order_id=item.order_id,
            member_id=item.member_id,
            entry_type='PIECE_WAGE',
            amount_paise=maker,
            description='70% piece wage credited to original maker',
        )
        await append_entry(
            db,
            order_id=item.order_id,
            member_id=body.rework_fixer_id,
            entry_type='REWORK_CREDIT',
            amount_paise=fixer,
            description='30% piece wage credited to rework fixer',
        )
        extra = {'maker_paise': maker, 'fixer_paise': fixer, 'rework_fixer_id': body.rework_fixer_id}
    item.status = body.verdict
    await db.commit()
    return {'qa_id': qa_id, 'status': item.status, **extra}

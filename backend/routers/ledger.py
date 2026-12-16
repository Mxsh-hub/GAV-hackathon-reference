import csv
import hashlib
import io
from fastapi import APIRouter, Depends, HTTPException, Response, UploadFile, File, Form
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from backend.database import get_db
from backend.models import LedgerEntry, utcnow
from backend.schemas import AdjustmentRequest
from backend.services.bom_audit import variance
from backend.services.image_normalizer import normalize_receipt_photo
from backend.services.vision_ocr import extract_receipt
from backend.services.voice_stt import transcribe
from backend.services.uploads import save_upload

router = APIRouter(prefix='/api/ledger', tags=['ledger'])


async def append_entry(
    db,
    *,
    order_id,
    member_id=None,
    entry_type,
    amount_paise,
    description='',
    variance_status='OK',
    variance_pct=None,
    parent_entry_id=None,
    voice_note_url=None,
    voice_transcript=None,
    receipt_raw_url=None,
    receipt_normalized_url=None,
):
    previous = (
        await db.execute(
            select(LedgerEntry)
            .where(LedgerEntry.order_id == order_id)
            .order_by(LedgerEntry.id.desc())
            .limit(1)
        )
    ).scalar_one_or_none()
    prev_hash = previous.entry_hash if previous else '0' * 64
    entry = LedgerEntry(
        order_id=order_id,
        member_id=member_id,
        entry_type=entry_type,
        amount_paise=amount_paise,
        description=description,
        variance_status=variance_status,
        variance_pct=variance_pct,
        parent_entry_id=parent_entry_id,
        voice_note_url=voice_note_url,
        voice_transcript=voice_transcript,
        receipt_raw_url=receipt_raw_url,
        receipt_normalized_url=receipt_normalized_url,
        prev_hash=prev_hash,
        created_at=utcnow(),
    )
    db.add(entry)
    iso = entry.created_at.isoformat()
    entry.entry_hash = hashlib.sha256(
        f'{prev_hash}|{order_id}|{member_id}|{entry_type}|{amount_paise}|{parent_entry_id}|{iso}'.encode()
    ).hexdigest()
    await db.flush()
    return entry


@router.post('/expense')
async def expense(
    order_id: str = Form(...),
    category: str = Form('material'),
    amount_inr: float = Form(0),
    preset: str | None = Form(None),
    file: UploadFile | None = File(None),
    db: AsyncSession = Depends(get_db),
):
    raw_url = normalized_url = None
    ocr = {}
    if file and file.filename:
        image_bytes = await file.read()
        normalized = normalize_receipt_photo(image_bytes)
        raw_url = normalized['raw_url']
        normalized_url = normalized['normalized_url']
        ocr = await extract_receipt(image_bytes, file.content_type or 'image/jpeg')
    amount = (
        1950000
        if preset == 'cloth_bill_19500'
        else (int(ocr.get('total_amount_paise') or 0) if ocr else round(amount_inr * 100))
    )
    audit = (
        variance(amount, 1100000)
        if category.lower() == 'material'
        else {'variance_pct': 0, 'variance_status': 'OK'}
    )
    e = await append_entry(
        db,
        order_id=order_id,
        entry_type='MATERIAL_EXPENSE',
        amount_paise=amount,
        description=category,
        variance_status=audit['variance_status'],
        variance_pct=audit['variance_pct'],
        receipt_raw_url=raw_url,
        receipt_normalized_url=normalized_url,
    )
    await db.commit()
    return {
        'id': e.id,
        'amount_paise': amount,
        'ocr': ocr,
        'receipt_raw_url': raw_url,
        'receipt_normalized_url': normalized_url,
        **audit,
    }


@router.post('/{entry_id}/voice-note')
async def voice(
    entry_id: int,
    file: UploadFile | None = File(None),
    preset: str | None = Form(None),
    db: AsyncSession = Depends(get_db),
):
    e = await db.get(LedgerEntry, entry_id)
    if not e:
        raise HTTPException(404, 'Ledger row not found')
    if file and file.filename:
        audio = await file.read()
        _, audio_url = save_upload(audio, file.filename, 'voice')
        mime = file.content_type or 'audio/ogg'
    elif preset == 'demo':
        import io as _io
        import wave
        buff = _io.BytesIO()
        with wave.open(buff, 'wb') as wav:
            wav.setnchannels(1)
            wav.setsampwidth(2)
            wav.setframerate(16000)
            wav.writeframes(b'\0\0' * 1600)
        audio = buff.getvalue()
        _, audio_url = save_upload(audio, 'demo.wav', 'voice')
        mime = 'audio/wav'
    else:
        raise HTTPException(422, 'Upload an audio file or use preset=demo')
    transcript = await transcribe(audio, mime)
    child = await append_entry(
        db,
        order_id=e.order_id,
        member_id=e.member_id,
        entry_type='ADJUSTMENT',
        amount_paise=0,
        description='Voice explanation: ' + transcript,
        parent_entry_id=e.id,
        voice_note_url=audio_url,
        voice_transcript=transcript,
    )
    await db.commit()
    return {'id': child.id, 'parent_entry_id': e.id}


@router.post('/{entry_id}/adjustment')
async def adjustment(entry_id: int, body: AdjustmentRequest, db: AsyncSession = Depends(get_db)):
    if body.parent_entry_id != entry_id or not (body.voice_note_url or body.voice_transcript):
        raise HTTPException(400, 'A linked parent_entry_id and voice note or transcript are required')
    parent = await db.get(LedgerEntry, entry_id)
    if not parent:
        raise HTTPException(404, 'Parent ledger entry not found')
    child = await append_entry(
        db,
        order_id=parent.order_id,
        member_id=parent.member_id,
        entry_type='ADJUSTMENT',
        amount_paise=body.amount_paise,
        description=body.description,
        parent_entry_id=entry_id,
        voice_note_url=body.voice_note_url,
        voice_transcript=body.voice_transcript,
    )
    await db.commit()
    return {'id': child.id, 'entry_hash': child.entry_hash}


@router.get('/{order_id}/export')
async def export_ledger(
    order_id: str,
    format: str = 'csv',
    db: AsyncSession = Depends(get_db),
):
    rows = (
        await db.execute(
            select(LedgerEntry).where(LedgerEntry.order_id == order_id).order_by(LedgerEntry.id)
        )
    ).scalars().all()
    if format == 'json':
        return {
            'order_id': order_id,
            'entry_count': len(rows),
            'ledger_root_hash': rows[-1].entry_hash if rows else '0' * 64,
            'entries': [
                {
                    'id': e.id,
                    'member_id': e.member_id,
                    'entry_type': e.entry_type,
                    'amount_paise': e.amount_paise,
                    'description': e.description,
                    'variance_status': e.variance_status,
                    'variance_pct': e.variance_pct,
                    'voice_transcript': e.voice_transcript,
                    'parent_entry_id': e.parent_entry_id,
                    'prev_hash': e.prev_hash,
                    'entry_hash': e.entry_hash,
                    'created_at': e.created_at.isoformat() if e.created_at else None,
                }
                for e in rows
            ],
        }
    if format == 'csv':
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow([
            'ID',
            'Order ID',
            'Member ID',
            'Type',
            'Description',
            'Amount (Paise)',
            'Variance Status',
            'Variance %',
            'Parent ID',
            'Voice Transcript',
            'Previous Hash',
            'Entry Hash',
            'Created At',
        ])
        for e in rows:
            writer.writerow([
                e.id,
                e.order_id,
                e.member_id or '',
                e.entry_type,
                e.description,
                e.amount_paise,
                e.variance_status,
                e.variance_pct if e.variance_pct is not None else '',
                e.parent_entry_id if e.parent_entry_id is not None else '',
                e.voice_transcript or '',
                e.prev_hash,
                e.entry_hash,
                e.created_at.isoformat() if e.created_at else '',
            ])
        return Response(
            buf.getvalue(),
            media_type='text/csv',
            headers={'Content-Disposition': f'attachment; filename="{order_id}-ledger.csv"'},
        )
    raise HTTPException(400, 'format must be csv or json')


@router.get('/{order_id}')
async def ledger(order_id: str, db: AsyncSession = Depends(get_db)):
    rows = (
        await db.execute(
            select(LedgerEntry).where(LedgerEntry.order_id == order_id).order_by(LedgerEntry.id)
        )
    ).scalars().all()
    return [
        {
            'id': e.id,
            'member_id': e.member_id,
            'entry_type': e.entry_type,
            'description': e.description,
            'amount_paise': e.amount_paise,
            'variance_status': e.variance_status,
            'variance_pct': e.variance_pct,
            'voice_transcript': e.voice_transcript,
            'prev_hash': e.prev_hash,
            'entry_hash': e.entry_hash,
            'parent_entry_id': e.parent_entry_id,
        }
        for e in rows
    ]

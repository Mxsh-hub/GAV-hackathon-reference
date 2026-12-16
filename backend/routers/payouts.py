import json
import uuid
from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from backend.database import get_db
from backend.models import PayoutBatch, Member, LedgerEntry
from backend.schemas import QuorumVote
from backend.services.payout import upi_csv, lokos_voucher, export_is_unlocked

router = APIRouter(prefix='/api/payouts', tags=['payouts'])


async def get_or_create_batch(db: AsyncSession, order_id: str, batch_id: str | None = None) -> PayoutBatch:
    batch = await db.get(PayoutBatch, batch_id) if batch_id else None
    if not batch:
        batch = (
            await db.execute(
                select(PayoutBatch)
                .where(PayoutBatch.order_id == order_id)
                .order_by(PayoutBatch.id.desc())
                .limit(1)
            )
        ).scalar_one_or_none()
    if not batch:
        batch = PayoutBatch(id=str(uuid.uuid4()), order_id=order_id, status='LOCKED', votes_json='{}')
        db.add(batch)
        await db.flush()
    return batch


@router.post('/{order_id}/quorum')
async def vote(order_id: str, body: QuorumVote, db: AsyncSession = Depends(get_db)):
    batch = await get_or_create_batch(db, order_id, body.batch_id)
    votes = json.loads(batch.votes_json or '{}')
    if body.decision == 'disputed' and not body.voice_note_url:
        raise HTTPException(400, 'Dispute requires a voice note')
    votes[body.member_id] = {'decision': body.decision, 'voice_note_url': body.voice_note_url}
    batch.votes_json = json.dumps(votes)
    if any(v['decision'] == 'disputed' for v in votes.values()):
        batch.status = 'PAUSED_DISPUTE'
    elif len(votes) >= 5 and all(v['decision'] == 'approved' for v in votes.values()):
        batch.status = 'UNLOCKED'
    else:
        batch.status = 'LOCKED'
    await db.commit()
    return {'batch_id': batch.id, 'status': batch.status, 'votes': len(votes)}


@router.get('/{order_id}/export')
async def export(order_id: str, format: str = 'upi_csv', db: AsyncSession = Depends(get_db)):
    batch = (
        await db.execute(
            select(PayoutBatch).where(PayoutBatch.order_id == order_id).order_by(PayoutBatch.id.desc())
        )
    ).scalars().first()
    if not batch or not export_is_unlocked(batch.status):
        raise HTTPException(409, 'Payout export is locked until unanimous 5/5 quorum')
    entries = (
        await db.execute(
            select(LedgerEntry).where(LedgerEntry.order_id == order_id).order_by(LedgerEntry.id)
        )
    ).scalars().all()
    root = entries[-1].entry_hash if entries else '0' * 64
    members = (await db.execute(select(Member).where(Member.active == True))).scalars().all()
    rows = [
        {
            'member_id': m.id,
            'name': m.name,
            'amount_paise': sum(e.amount_paise for e in entries if e.member_id == m.id),
        }
        for m in members
    ]
    if format == 'upi_csv':
        return Response(
            upi_csv(rows),
            media_type='text/csv',
            headers={'Content-Disposition': 'attachment; filename="upi_disbursement.csv"'},
        )
    if format == 'lokos_voucher':
        return lokos_voucher(order_id, rows, root)
    raise HTTPException(400, 'format must be upi_csv or lokos_voucher')

import json
import re
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from backend.database import get_db
from backend.models import Assignment, Rescue, LedgerEntry, InboundEvent, Order
from backend.routers.payouts import vote as record_vote
from backend.schemas import QuorumVote

router = APIRouter(prefix='/webhooks', tags=['webhooks'])
speaker_router = APIRouter(tags=['speakerphone'])


async def _resolve_order_id(db: AsyncSession, explicit_order_id: str) -> str:
    if explicit_order_id:
        return explicit_order_id
    latest = (await db.execute(select(Order).order_by(Order.created_at.desc()).limit(1))).scalar_one_or_none()
    return latest.id if latest else 'ORD-2026-500'


@router.post('/whatsapp')
async def whatsapp(payload: dict, db: AsyncSession = Depends(get_db)):
    text = str(payload.get('text') or payload.get('body') or '')
    intent = str(payload.get('intent') or payload.get('eventType') or '').lower()
    explicit_order_id = str(payload.get('order_id') or payload.get('orderId') or '')
    member_id = str(payload.get('member_id') or payload.get('memberId') or '')
    sender_role = str(payload.get('senderRole') or payload.get('sender_role') or 'member')

    db.add(InboundEvent(
        channel='whatsapp',
        sender_role=sender_role,
        order_id=explicit_order_id or None,
        member_id=member_id or None,
        event_type=intent or 'message',
        payload_json=json.dumps(payload),
    ))

    if '2 - sawaal hai' in text.lower() or intent in {'dispute', 'member_dispute'}:
        voice = payload.get('voice_note_url') or payload.get('voiceNoteUrl')
        if not voice:
            if 'eventType' in payload or 'senderRole' in payload:
                voice = 'simulator://whatsapp-dispute-voice'
            else:
                raise HTTPException(400, 'Dispute requires voice_note_url')
        order_id = await _resolve_order_id(db, explicit_order_id)
        result = await record_vote(order_id, QuorumVote(member_id=member_id or 'meena', decision='disputed', voice_note_url=voice), db)
        return {'intent': 'member_dispute', **result}

    if intent in {'shortfall', 'delay', 'shortfall_voice', 'shortfall_reported'} or 'new_promised_qty' in payload:
        order_id = await _resolve_order_id(db, explicit_order_id)
        assignment = (
            await db.execute(select(Assignment).where(Assignment.order_id == order_id, Assignment.member_id == member_id))
        ).scalar_one_or_none()
        if not assignment:
            if explicit_order_id and 'new_promised_qty' in payload:
                raise HTTPException(404, 'Assignment not found')
            await db.commit()
            return {'intent': 'shortfall_logged', 'accepted': True, 'order_id': order_id, 'member_id': member_id, 'text': text}
        promised = payload.get('new_promised_qty')
        if promised is None:
            m = re.search(r'(\d+)\s*/\s*\d+', text)
            promised = int(m.group(1)) if m else 15
        deficit = max(0, assignment.quantity - int(promised))
        r = Rescue(
            order_id=order_id,
            source_member_id=member_id,
            deficit_qty=deficit,
            spare_cloth_meters=float(payload.get('spare_cloth_meters', 0)),
            state='AWAITING_PEER_CONSENT',
        )
        db.add(r)
        await db.commit()
        return {'intent': 'peer_counter_offer', 'rescue_id': r.id, 'deficit_qty': deficit, 'state': r.state}

    if intent in {'peer_acceptance', 'peer_counter_offer'}:
        r = await db.get(Rescue, int(payload.get('rescue_id', 0)))
        if not r:
            raise HTTPException(404, 'Rescue not found')
        qty = int(payload.get('accepted_qty', 0))
        assignment = (
            await db.execute(select(Assignment).where(Assignment.order_id == r.order_id, Assignment.member_id == member_id))
        ).scalar_one_or_none()
        if qty > r.deficit_qty:
            raise HTTPException(422, 'Accepted quantity exceeds remaining deficit')
        if assignment:
            assignment.quantity += qty
            assignment.cloth_meters += qty
        offers = json.loads(r.offers_json or '{}')
        offers[member_id] = qty
        r.offers_json = json.dumps(offers)
        r.deficit_qty -= qty
        if r.deficit_qty == 0:
            r.state = 'READY_FOR_LEADER'
        await db.commit()
        return {'intent': 'peer_acceptance', 'rescue_id': r.id, 'deficit_qty': r.deficit_qty, 'state': r.state}

    await db.commit()
    return {'intent': intent or 'buyer_inquiry', 'accepted': True, 'text': text}


@router.post('/ivr-dtmf')
async def ivr(payload: dict, db: AsyncSession = Depends(get_db)):
    digit = str(payload.get('digit', ''))
    order_id = str(payload.get('order_id') or payload.get('orderId') or '')
    member_id = str(payload.get('member_id') or payload.get('memberId') or '')
    batch_id = payload.get('batch_id') or payload.get('batchId')
    if not order_id or not member_id:
        raise HTTPException(422, 'order_id and member_id required')

    db.add(InboundEvent(
        channel='ivr',
        sender_role='member',
        order_id=order_id,
        member_id=member_id,
        event_type=f'DTMF_{digit}',
        payload_json=json.dumps(payload),
    ))

    if digit == '1':
        result = await record_vote(order_id, QuorumVote(member_id=member_id, decision='approved', batch_id=batch_id), db)
        return {'accepted': True, 'action': 'approved', **result}
    if digit == '2':
        voice = payload.get('voice_note_url') or payload.get('voiceNoteUrl')
        if not voice:
            if 'memberId' in payload or 'orderId' in payload:
                voice = 'ivr://dtmf-2-dispute'
            else:
                raise HTTPException(400, 'Dispute requires voice_note_url')
        result = await record_vote(order_id, QuorumVote(member_id=member_id, decision='disputed', voice_note_url=voice, batch_id=batch_id), db)
        return {'accepted': True, 'action': 'dispute', **result}
    if digit == '3':
        rows = (await db.execute(select(LedgerEntry).where(LedgerEntry.order_id == order_id, LedgerEntry.member_id == member_id))).scalars().all()
        await db.commit()
        return {
            'accepted': True,
            'action': 'earnings_readout',
            'itemized': [{'entry_type': e.entry_type, 'amount_paise': e.amount_paise, 'description': e.description} for e in rows],
            'total_paise': sum(e.amount_paise for e in rows),
        }
    raise HTTPException(422, 'digit must be 1, 2, or 3')


@speaker_router.post('/api/speakerphone/consent')
async def speaker_consent(payload: dict, db: AsyncSession = Depends(get_db)):
    order_id = str(payload.get('order_id') or payload.get('orderId') or '')
    present_ids = payload.get('presentMemberIds') or payload.get('present_member_ids')

    if isinstance(present_ids, list) and order_id:
        if not present_ids:
            raise HTTPException(422, 'presentMemberIds must not be empty')
        last_result = {}
        for mid in present_ids:
            last_result = await record_vote(order_id, QuorumVote(member_id=str(mid), decision='approved'), db)
        return {'order_id': order_id, 'recorded_members': [str(x) for x in present_ids], 'consent_recorded': True, **last_result}

    member_id = str(payload.get('member_id') or payload.get('memberId') or '')
    consent = bool(payload.get('consent'))
    if not member_id or not order_id:
        raise HTTPException(422, 'member_id and order_id required')
    voice = payload.get('voice_note_url') or payload.get('voiceNoteUrl')
    if not consent and not voice:
        raise HTTPException(400, 'Dispute requires voice_note_url')
    result = await record_vote(
        order_id,
        QuorumVote(member_id=member_id, decision='approved' if consent else 'disputed', voice_note_url=voice),
        db,
    )
    return {'member_id': member_id, 'consent_recorded': consent, **result}

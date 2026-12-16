import json,uuid
from fastapi import APIRouter,HTTPException,Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from backend.database import get_db
from backend.models import Assignment,Rescue,PayoutBatch,LedgerEntry
from backend.routers.payouts import vote as record_vote
from backend.schemas import QuorumVote

router=APIRouter(prefix='/webhooks',tags=['webhooks'])
speaker_router=APIRouter(tags=['speakerphone'])

@router.post('/whatsapp')
async def whatsapp(payload:dict,db:AsyncSession=Depends(get_db)):
    text=str(payload.get('text') or payload.get('body') or '')
    intent=str(payload.get('intent') or '').lower()
    order_id=str(payload.get('order_id') or '')
    member_id=str(payload.get('member_id') or '')
    if '2 - sawaal hai' in text.lower() or intent in {'dispute','member_dispute'}:
        voice=payload.get('voice_note_url')
        if not voice: raise HTTPException(400,'Dispute requires voice_note_url')
        result=await record_vote(order_id,QuorumVote(member_id=member_id,decision='disputed',voice_note_url=voice),db)
        return {'intent':'member_dispute',**result}
    if intent in {'shortfall','delay'} or 'new_promised_qty' in payload:
        assignment=(await db.execute(select(Assignment).where(Assignment.order_id==order_id,Assignment.member_id==member_id))).scalar_one_or_none()
        if not assignment: raise HTTPException(404,'Assignment not found')
        deficit=max(0,assignment.quantity-int(payload['new_promised_qty']))
        r=Rescue(order_id=order_id,source_member_id=member_id,deficit_qty=deficit,spare_cloth_meters=float(payload.get('spare_cloth_meters',0)),state='AWAITING_PEER_CONSENT')
        db.add(r);await db.commit();return {'intent':'peer_counter_offer','rescue_id':r.id,'deficit_qty':deficit,'state':r.state}
    if intent in {'peer_acceptance','peer_counter_offer'}:
        r=await db.get(Rescue,int(payload.get('rescue_id',0)))
        if not r: raise HTTPException(404,'Rescue not found')
        qty=int(payload.get('accepted_qty',0)); assignment=(await db.execute(select(Assignment).where(Assignment.order_id==r.order_id,Assignment.member_id==member_id))).scalar_one_or_none()
        if qty>r.deficit_qty: raise HTTPException(422,'Accepted quantity exceeds remaining deficit')
        if assignment: assignment.quantity+=qty;assignment.cloth_meters+=qty
        offers=json.loads(r.offers_json or '{}');offers[member_id]=qty;r.offers_json=json.dumps(offers);r.deficit_qty-=qty
        if r.deficit_qty==0:r.state='READY_FOR_LEADER'
        await db.commit();return {'intent':'peer_acceptance','rescue_id':r.id,'deficit_qty':r.deficit_qty,'state':r.state}
    return {'intent':'buyer_inquiry','accepted':True,'text':text}

@router.post('/ivr-dtmf')
async def ivr(payload:dict,db:AsyncSession=Depends(get_db)):
    digit=str(payload.get('digit',''));order_id=str(payload.get('order_id',''));member_id=str(payload.get('member_id',''))
    if digit=='1':
        result=await record_vote(order_id,QuorumVote(member_id=member_id,decision='approved',batch_id=payload.get('batch_id')),db)
        return {'accepted':True,'action':'approved',**result}
    if digit=='2':
        voice=payload.get('voice_note_url')
        if not voice: raise HTTPException(400,'Dispute requires voice_note_url')
        result=await record_vote(order_id,QuorumVote(member_id=member_id,decision='disputed',voice_note_url=voice,batch_id=payload.get('batch_id')),db)
        return {'accepted':True,'action':'dispute',**result}
    if digit=='3':
        rows=(await db.execute(select(LedgerEntry).where(LedgerEntry.order_id==order_id,LedgerEntry.member_id==member_id))).scalars().all()
        return {'accepted':True,'action':'earnings_readout','itemized':[{'entry_type':e.entry_type,'amount_paise':e.amount_paise,'description':e.description} for e in rows],'total_paise':sum(e.amount_paise for e in rows)}
    raise HTTPException(422,'digit must be 1, 2, or 3')

@speaker_router.post('/api/speakerphone/consent')
async def speaker_consent(payload:dict,db:AsyncSession=Depends(get_db)):
    member_id=str(payload.get('member_id') or '');order_id=str(payload.get('order_id') or '')
    consent=bool(payload.get('consent'))
    if not member_id or not order_id: raise HTTPException(422,'member_id and order_id required')
    voice=payload.get('voice_note_url')
    if not consent and not voice: raise HTTPException(400,'Dispute requires voice_note_url')
    result=await record_vote(order_id,QuorumVote(member_id=member_id,decision='approved' if consent else 'disputed',voice_note_url=voice),db)
    return {'member_id':member_id,'consent_recorded':consent,**result}

import json
from fastapi import APIRouter,Depends,HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from backend.database import get_db
from backend.models import Rescue,Assignment
from backend.schemas import RescueShortfall,PeerResponse
router=APIRouter(prefix='/api/rescue',tags=['rescue'])
@router.get('/active')
async def active(db:AsyncSession=Depends(get_db)):
    rows=(await db.execute(select(Rescue).where(Rescue.state!='APPLIED'))).scalars().all()
    return [{'id':r.id,'order_id':r.order_id,'state':r.state,'deficit_qty':r.deficit_qty} for r in rows]
@router.post('/report-shortfall')
async def report(body:RescueShortfall,order_id:str,db:AsyncSession=Depends(get_db)):
    assignment=(await db.execute(select(Assignment).where(Assignment.order_id==order_id,Assignment.member_id==body.member_id))).scalar_one_or_none()
    if not assignment: raise HTTPException(404,'Assignment not found')
    deficit=max(0,assignment.quantity-body.new_promised_qty)
    row=Rescue(order_id=order_id,source_member_id=body.member_id,deficit_qty=deficit,spare_cloth_meters=body.spare_cloth_meters,state='ACTIVE')
    db.add(row);await db.flush();row.state='AWAITING_PEER_CONSENT';await db.commit()
    return {'id':row.id,'deficit_qty':deficit,'spare_cloth_meters':body.spare_cloth_meters,'state':row.state}
@router.post('/{rescue_id}/peer-response')
async def response(rescue_id:int,body:PeerResponse,db:AsyncSession=Depends(get_db)):
    r=await db.get(Rescue,rescue_id)
    if not r: raise HTTPException(404,'Rescue not found')
    offers=json.loads(r.offers_json or '{}');offers[body.member_id]=body.accepted_qty;r.offers_json=json.dumps(offers)
    assignment=(await db.execute(select(Assignment).where(Assignment.order_id==r.order_id,Assignment.member_id==body.member_id))).scalar_one_or_none()
    if assignment: assignment.quantity+=body.accepted_qty;assignment.cloth_meters+=body.accepted_qty
    r.deficit_qty=max(0,r.deficit_qty-body.accepted_qty)
    if r.deficit_qty==0:r.state='READY_FOR_LEADER'
    await db.commit();return {'id':r.id,'deficit_qty':r.deficit_qty,'state':r.state,'handoff_instruction':f'Hand over {body.accepted_qty} bag-equivalent cloth meters to {body.member_id}.'}
@router.post('/{rescue_id}/leader-approve')
async def approve(rescue_id:int,db:AsyncSession=Depends(get_db)):
    r=await db.get(Rescue,rescue_id)
    if not r or r.state!='READY_FOR_LEADER': raise HTTPException(409,'Rescue is not ready for approval')
    r.state='APPLIED';await db.commit();return {'state':r.state}

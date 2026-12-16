import asyncio
import os
from PIL import Image,ImageDraw
from sqlalchemy import delete
from backend.database import SessionLocal,get_engine
from backend.models import Base,Member,Order,Assignment,LedgerEntry,Rescue,QASample,PayoutBatch
MEMBERS=[('sunita','Sunita'),('kavya','Kavya'),('meena','Meena'),('priya','Priya'),('asha','Asha')]
async def seed(db=None):
    owned=db is None
    if owned:
        engine=get_engine()
        async with engine.begin() as c: await c.run_sync(Base.metadata.create_all)
        db=SessionLocal(bind=engine)
    try:
        for model in (LedgerEntry,Assignment,Rescue,QASample,PayoutBatch,Order,Member): await db.execute(delete(model))
        for mid,name in MEMBERS: db.add(Member(id=mid,name=name,capacity_qty=120,wage_floor_paise_hour=9000))
        order=Order(id='demo-500-tote',product_type='tote bag',quantity=500,buyer_offer_paise=2700000,true_floor_paise=3950000,status='ALLOCATED',spec_json='{"fabric_gsm":220}')
        db.add(order)
        await db.flush()
        for mid,_ in MEMBERS: db.add(Assignment(order_id=order.id,member_id=mid,quantity=100,piece_rate_paise=7900,cloth_meters=100))
        from backend.routers.ledger import append_entry
        await append_entry(db,order_id=order.id,entry_type='MATERIAL_EXPENSE',amount_paise=1950000,description='Demo cloth bill',variance_status='VARIANCE_REVIEW',variance_pct=77.2727)
        os.makedirs('./uploads/demo',exist_ok=True)
        golden=Image.new('RGB',(518,518),(128,128,128));d=ImageDraw.Draw(golden);d.rectangle((95,60,422,458),fill=(172,126,90),outline=(60,45,35),width=8);d.line((150,80,150,20),fill=(60,45,35),width=14);d.line((365,80,365,20),fill=(60,45,35),width=14)
        golden.save('./uploads/demo/golden_tote.png')
        defect=Image.new('RGB',(518,518),(182,151,106));d=ImageDraw.Draw(defect);d.rectangle((95,60,422,458),fill=(190,145,98),outline=(68,48,36),width=8);d.line((165,83,165,20),fill=(68,48,36),width=14);d.line((365,80,365,20),fill=(68,48,36),width=14)
        defect.save('./uploads/demo/day2_defect_tote.png')
        receipt=Image.new('RGB',(700,950),(255,244,207));d=ImageDraw.Draw(receipt);d.text((45,45),'KACCHA BILL - SHREE CLOTH HOUSE',fill=(40,30,20));d.text((45,145),'Cotton fabric  100 m',fill=(40,30,20));d.text((45,235),'Total: Rs. 19,500',fill=(40,30,20));d.line((45,300,650,300),fill=(75,55,30),width=3);receipt.save('./uploads/demo/kaccha_cloth_bill_19500.png')
        await db.commit(); return {'status':'reset','order_id':order.id,'quantity':500,'members':5}
    finally:
        if owned: await db.close()
if __name__=='__main__': asyncio.run(seed())

import io
import httpx
import pytest
import pytest_asyncio
from PIL import Image
from sqlalchemy.ext.asyncio import create_async_engine,async_sessionmaker
from sqlalchemy.pool import StaticPool
from backend.models import Base,Member,Order,Assignment
from backend.database import get_db
from backend.main import app

@pytest_asyncio.fixture
async def api_client():
    engine=create_async_engine('sqlite+aiosqlite://',connect_args={'check_same_thread':False},poolclass=StaticPool)
    async with engine.begin() as conn: await conn.run_sync(Base.metadata.create_all)
    factory=async_sessionmaker(engine,expire_on_commit=False)
    async def override_db():
        async with factory() as session: yield session
    app.dependency_overrides[get_db]=override_db
    async with factory() as db:
        db.add(Order(id='api-order',quantity=500,buyer_offer_paise=2700000,true_floor_paise=3950000,unit_wage_paise=3200))
        for mid,name in [('sunita','Sunita'),('kavya','Kavya'),('meena','Meena'),('priya','Priya'),('asha','Asha')]:
            db.add(Member(id=mid,name=name,capacity_qty=120));db.add(Assignment(order_id='api-order',member_id=mid,quantity=100,piece_rate_paise=3200,cloth_meters=100))
        await db.commit()
    transport=httpx.ASGITransport(app=app)
    client=httpx.AsyncClient(transport=transport,base_url='http://test')
    yield client
    await client.aclose();await engine.dispose();app.dependency_overrides.clear()

def image_bytes(color=(180,140,100)):
    f=io.BytesIO();Image.new('RGB',(120,160),color).save(f,format='PNG');return f.getvalue()

@pytest.mark.asyncio
async def test_http_health_and_order_intake(api_client,monkeypatch):
    import backend.routers.orders as order_router
    async def no_llm(_): return {'offline':True}
    monkeypatch.setattr(order_router,'route_message',no_llm)
    assert (await api_client.get('/health')).status_code==200
    response=await api_client.post('/api/orders/intake',data={'text':'Need 500 tote bags','preset':'lowball_500_tote','quantity':'500','buyer_offer_inr':'27000'})
    assert response.status_code==200,response.text
    body=response.json();assert body['buyer_offer_paise']==2700000 and body['true_floor_paise']==3950000

@pytest.mark.asyncio
async def test_http_rescue_qa_ledger_and_payout(api_client,monkeypatch):
    async def fast_feedback(golden,sample): return {'similarity':.95,'feedback':'Silai achchi hai.'}
    import backend.routers.qa as qa_router
    monkeypatch.setattr(qa_router,'score_and_feedback',fast_feedback)
    async def run():
        short=await api_client.post('/api/rescue/report-shortfall?order_id=api-order',json={'member_id':'sunita','new_promised_qty':85,'spare_cloth_meters':10})
        assert short.status_code==200; rid=short.json()['id']
        peer=await api_client.post(f'/api/rescue/{rid}/peer-response',json={'member_id':'kavya','accepted_qty':15})
        assert peer.json()['state']=='READY_FOR_LEADER'
        golden=await api_client.post('/api/qa/golden-sample',data={'order_id':'api-order'},files={'file':('golden.png',image_bytes(),'image/png')})
        assert golden.status_code==200,golden.text
        sample=await api_client.post('/api/qa/submit-sample',data={'order_id':'api-order','member_id':'sunita'},files={'file':('day.png',image_bytes((175,135,95)),'image/png')})
        assert sample.status_code==200,sample.text;qa_id=sample.json()['qa_id']
        verdict=await api_client.post(f'/api/qa/{qa_id}/verdict',json={'verdict':'REQUEST_REWORK','rework_fixer_id':'kavya'})
        assert verdict.status_code==200
        expense=await api_client.post('/api/ledger/expense',data={'order_id':'api-order','preset':'cloth_bill_19500'})
        assert expense.status_code==200 and expense.json()['variance_status']=='VARIANCE_REVIEW'
        ledger=await api_client.get('/api/ledger/api-order');assert ledger.status_code==200
        locked=await api_client.get('/api/payouts/api-order/export?format=upi_csv');assert locked.status_code==409
        batch=None
        for mid in ['sunita','kavya','meena','priya','asha']:
            vote=await api_client.post('/api/payouts/api-order/quorum',json={'member_id':mid,'decision':'approved','batch_id':batch})
            assert vote.status_code==200;batch=vote.json()['batch_id']
        export=await api_client.get('/api/payouts/api-order/export?format=upi_csv');assert export.status_code==200
        voucher=await api_client.get('/api/payouts/api-order/export?format=lokos_voucher');assert voucher.status_code==200
    await run()

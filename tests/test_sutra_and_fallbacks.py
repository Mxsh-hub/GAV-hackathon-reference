import io
import httpx
import pytest
import pytest_asyncio
from PIL import Image
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker
from sqlalchemy.pool import StaticPool

from backend.config import settings
from backend.database import get_db
from backend.llm import call_vision, route_message
from backend.main import app
from backend.models import Assignment, Base, Member, Order
from backend.services.order_vision import parse_reference
from backend.services.rag_norms import lookup_norms
from backend.services.vision_ocr import extract_receipt
from backend.services.voice_stt import transcribe


@pytest_asyncio.fixture
async def client():
    engine = create_async_engine(
        'sqlite+aiosqlite://',
        connect_args={'check_same_thread': False},
        poolclass=StaticPool,
    )
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    factory = async_sessionmaker(engine, expire_on_commit=False)

    async def override_db():
        async with factory() as session:
            yield session

    app.dependency_overrides[get_db] = override_db
    async with factory() as db:
        db.add(Order(
            id='ORD-2026-500',
            product_type='tote bag',
            quantity=500,
            buyer_offer_paise=2700000,
            true_floor_paise=3950000,
            unit_wage_paise=3400,
            status='ALLOCATED',
        ))
        for mid, name in [('sunita', 'Sunita'), ('kavya', 'Kavya'), ('meena', 'Meena'), ('priya', 'Priya'), ('asha', 'Asha')]:
            db.add(Member(id=mid, name=name, capacity_qty=120, wage_floor_paise_hour=9000))
            db.add(Assignment(order_id='ORD-2026-500', member_id=mid, quantity=100, piece_rate_paise=3400, cloth_meters=100))
        await db.commit()

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url='http://test') as ac:
        yield ac
    await engine.dispose()
    app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_sutra_v1_whatsapp_ondc_db_and_aiml_endpoints(client, monkeypatch):
    monkeypatch.setattr(settings, 'MOCK_MODE', True)

    # 1. WhatsApp member inbound, leader decision, dealer negotiate
    r_in = await client.post('/api/v1/whatsapp/member/inbound', json={
        'craftId': 'pochampally-ikat',
        'senderPhone': '+919848011212',
        'messageType': 'media_capture',
        'text': 'Batch of 12 silk dupattas ready',
    })
    assert r_in.status_code == 200
    assert r_in.json()['mode'] == 'live'
    assert r_in.json()['craftId'] == 'pochampally-ikat'

    r_neg = await client.post('/api/v1/whatsapp/dealer/negotiate', json={
        'craftId': 'pochampally-ikat',
        'dealerPhone': '+919820477100',
        'offerText': 'Offer ₹1,600 for 30 units in 10 days, no advance',
    })
    assert r_neg.status_code == 200
    assert r_neg.json()['nextState'] == 'LOWBALL_BLOCKED'
    assert r_neg.json()['isLowball'] is True

    r_dec = await client.post('/api/v1/whatsapp/leader/decision', json={
        'orderId': 'ORD-2026-500',
        'craftId': 'pochampally-ikat',
        'decision': 'APPROVE',
        'unitPrice': 3450,
        'quantity': 30,
    })
    assert r_dec.status_code == 200
    assert r_dec.json()['escrowStatus'] == 'ADVANCE_RELEASED'

    # 2. ONDC catalog generate + order intake
    r_cat = await client.post('/api/v1/ondc/catalog/generate', json={
        'itemId': 'SHG-BAG-001',
        'fairPriceFloorInr': 79,
        'scaleReference': 'INR_10_NOTE',
    })
    assert r_cat.status_code == 200
    catalog = r_cat.json()['catalog']
    assert catalog['context']['domain'] == 'ONDC:RET16'
    assert catalog['message']['catalog']['bpp/providers'][0]['items'][0]['price']['fairprice_floor_locked'] == '79'

    r_intake = await client.post('/api/v1/ondc/orders/intake', json={
        'itemId': 'SHG-BAG-001',
        'quantity': 500,
        'lockedUnitPrice': 60,
        'triggerClusterSwarm': True,
    })
    assert r_intake.status_code == 200
    intake_body = r_intake.json()
    assert intake_body['floorProtected'] is True
    assert intake_body['lockedUnitPrice'] == 79
    assert intake_body['routingMode'] == 'CLUSTER_SWARM'

    r_intake_committed = await client.post('/api/v1/ondc/orders/intake', json={
        'itemId': 'SHG-BAG-001',
        'quantity': 90,
        'committedUnits': 108,
        'lockedUnitPrice': 79,
        'triggerClusterSwarm': True,
    })
    assert r_intake_committed.status_code == 200
    c_body = r_intake_committed.json()
    assert c_body['routingMode'] == 'CLUSTER_SWARM'
    assert c_body['shgsRequired'] == 2
    assert c_body['womenEngaged'] == 30
    assert c_body['autoPaused'] is True

    r_intake_forced = await client.post('/api/v1/ondc/orders/intake', json={
        'itemId': 'SHG-BAG-001',
        'quantity': 90,
        'lockedUnitPrice': 79,
        'triggerClusterSwarm': True,
    })
    assert r_intake_forced.status_code == 200
    f_body = r_intake_forced.json()
    assert f_body['routingMode'] == 'CLUSTER_SWARM'
    assert f_body['shgsRequired'] == 2
    assert f_body['womenEngaged'] == 30

    # 3. DB read/patch endpoints
    r_crafts = await client.get('/api/v1/db/crafts')
    assert r_crafts.status_code == 200
    assert len(r_crafts.json()['crafts']) == 3
    assert len(r_crafts.json()['members']) == 5

    r_shg = await client.get('/api/v1/db/shg/pochampally-ikat/ledger')
    assert r_shg.status_code == 200
    assert r_shg.json()['clusterId'] == 'pochampally-ikat'
    assert len(r_shg.json()['clusterSplit']) >= 1

    r_escrow = await client.patch('/api/v1/db/orders/ORD-2026-500/escrow', json={
        'escrowStatus': 'ADVANCE_RELEASED',
        'advanceAmountInr': 36225,
        'makerQrCount': 5,
    })
    assert r_escrow.status_code == 200
    assert r_escrow.json()['escrowStatus'] == 'ADVANCE_RELEASED'
    assert r_escrow.json()['makerQrCount'] == 5

    # 4. AI/ML endpoints
    r_vis = await client.post('/api/v1/aiml/vision/calibrate', json={
        'craftId': 'moradabad-brass',
        'mode': 'opencv',
        'preserveOriginalCraftPixels': True,
    })
    assert r_vis.status_code == 200
    assert r_vis.json()['craftId'] == 'moradabad-brass'
    assert r_vis.json()['vision']['scaleFactor'] == '11.8 px/mm'

    r_oracle = await client.post('/api/v1/aiml/pricing/oracle', json={
        'craftId': 'pochampally-ikat',
        'rawMaterialCost': 1150,
        'masterDays': 3,
        'dailyFairWage': 367,
        'hiddenHouseholdLabor': 650,
        'includeHiddenLabor': True,
        'wholesaleMarginSpread': 549,
        'retailToWholesaleRatio': 1.565,
    })
    assert r_oracle.status_code == 200
    assert r_oracle.json()['floor'] == 2901
    assert r_oracle.json()['wholesale'] == 3450

    r_eval = await client.post('/api/v1/aiml/negotiator/evaluate', json={
        'craftId': 'pochampally-ikat',
        'offerText': 'Offer ₹3,500 for 20 dupattas in 14 days',
        'lockedFloor': 2901,
        'recommendedWholesale': 3450,
    })
    assert r_eval.status_code == 200
    eval_body = r_eval.json()
    assert eval_body['nextState'] == 'SWARM_QUOTED'
    assert eval_body['proposal']['unitPrice'] == 3500
    assert len(eval_body['proposal']['clusterSplit']) == 5


@pytest.mark.asyncio
async def test_webhooks_camelcase_and_sakhiflow_routes(client):
    # Orders list, detail, idempotent allocate
    orders_list = await client.get('/api/orders')
    assert orders_list.status_code == 200
    assert any(o['order_id'] == 'ORD-2026-500' for o in orders_list.json())

    order_detail = await client.get('/api/orders/ORD-2026-500')
    assert order_detail.status_code == 200
    assert len(order_detail.json()['allocations']) == 5

    re_alloc = await client.post('/api/orders/ORD-2026-500/allocate')
    assert re_alloc.status_code == 200
    assert len(re_alloc.json()['allocations']) == 5

    # WhatsApp camelCase webhook
    wa = await client.post('/webhooks/whatsapp', json={
        'senderRole': 'member',
        'memberId': 'sunita',
        'eventType': 'SHORTFALL_VOICE',
        'text': 'Delivered 15/40 bags, 10m unused cloth left.',
    })
    assert wa.status_code == 200

    # IVR DTMF camelCase: digit 2 pause, digit 3 earnings, digit 1 approve, speakerphone batch consent
    ivr2 = await client.post('/webhooks/ivr-dtmf', json={'memberId': 'meena', 'digit': '2', 'orderId': 'ORD-2026-500'})
    assert ivr2.status_code == 200
    assert ivr2.json()['status'] == 'PAUSED_DISPUTE'

    ivr3 = await client.post('/webhooks/ivr-dtmf', json={'memberId': 'meena', 'digit': '3', 'orderId': 'ORD-2026-500'})
    assert ivr3.status_code == 200
    assert ivr3.json()['action'] == 'earnings_readout'

    sp = await client.post('/api/speakerphone/consent', json={
        'orderId': 'ORD-2026-500',
        'presentMemberIds': ['sunita', 'kavya', 'meena', 'priya', 'asha'],
    })
    assert sp.status_code == 200
    assert sp.json()['status'] == 'UNLOCKED'

    q_status = await client.get('/api/payouts/ORD-2026-500/quorum')
    assert q_status.status_code == 200
    assert q_status.json()['status'] == 'UNLOCKED'
    assert q_status.json()['approved_count'] == 5

    verify = await client.get('/api/ledger/ORD-2026-500/verify')
    assert verify.status_code == 200
    assert verify.json()['valid'] is True


@pytest.mark.asyncio
async def test_ai_and_llm_fallbacks_never_crash(monkeypatch):
    # Force unreachable local Ollama and empty API keys, with MOCK_MODE=False
    monkeypatch.setattr(settings, 'MOCK_MODE', False)
    monkeypatch.setattr(settings, 'LOCAL_LLM_BASE_URL', 'http://127.0.0.1:59999/v1')
    monkeypatch.setattr(settings, 'LOCAL_LLM_TIMEOUT_SEC', 1)
    monkeypatch.setattr(settings, 'OPENROUTER_API_KEY', '')
    monkeypatch.setattr(settings, 'GEMINI_API_KEY', '')

    res = await route_message([{'role': 'user', 'content': 'Sunita ka shortfall report karna hai'}])
    assert res['fallback'] is True
    assert res['choices'][0]['message']['content']

    vis = await call_vision('Check stitching', 'data:image/png;base64,iVBORw0KGgo=')
    assert isinstance(vis, str) and len(vis) > 0

    stt = await transcribe(b'RIFFdemo', 'audio/wav')
    assert isinstance(stt, str) and len(stt) > 0

    buf = io.BytesIO()
    Image.new('RGB', (40, 40), (200, 180, 150)).save(buf, format='JPEG')
    ocr = await extract_receipt(buf.getvalue())
    assert ocr['total_amount_paise'] == 1950000

    spec = await parse_reference(buf.getvalue())
    assert spec['product_type'] == 'tote bag'

    norms = await lookup_norms('minimum wage cloth bill')
    assert norms['cloth_bill_norm_paise'] == 1100000
    assert len(norms['matched_rules']) >= 1

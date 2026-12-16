import io
import httpx
import pytest
import pytest_asyncio
from PIL import Image,ImageDraw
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

def banknote_image_bytes(denomination='100'):
    from backend.services.image_normalizer import _INR_NOTE_REFERENCE_BGR

    reference_bgr = _INR_NOTE_REFERENCE_BGR[denomination]
    reference_rgb = tuple(reversed(reference_bgr))
    image = Image.new('RGB', (1200, 896), (92, 92, 92))
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((900, 650, 1080, 730), radius=3, fill=reference_rgb, outline=(35, 45, 80), width=3)
    draw.rectangle((912, 661, 955, 719), fill=(120, 115, 165), outline=(225, 220, 235), width=2)
    draw.line((963, 668, 1066, 668), fill=(75, 80, 130), width=3)
    draw.line((963, 680, 1055, 680), fill=(95, 100, 145), width=2)
    draw.line((963, 696, 1065, 696), fill=(80, 85, 135), width=2)
    draw.text((990, 704), denomination, fill=(45, 50, 90))
    output = io.BytesIO()
    image.save(output, format='PNG')
    return output.getvalue()


@pytest.mark.parametrize('denomination', ['10', '20', '50', '100', '200', '500', '2000'])
def test_vision_detects_supported_inr_note_denominations(denomination):
    from backend.services.image_normalizer import _detect_inr_note_reference, _read

    detected = _detect_inr_note_reference(_read(banknote_image_bytes(denomination)))
    assert detected['denomination'] == denomination


def test_banknote_reference_corrects_a_simulated_camera_color_cast():
    cv2 = pytest.importorskip('cv2')
    import numpy as np
    from backend.services.image_normalizer import (
        _INR_NOTE_REFERENCE_BGR,
        _apply_inr_note_reference,
        _read,
    )

    source = _read(banknote_image_bytes())
    cast = np.clip(
        source.astype(np.float32) * np.array([0.8, 1.04, 1.15], dtype=np.float32),
        0,
        255,
    ).astype(np.uint8)
    corrected, _ = _apply_inr_note_reference(cast, (75, 72.5, 15, 9), '100')
    target_lab = cv2.cvtColor(
        np.uint8([[_INR_NOTE_REFERENCE_BGR['100']]]), cv2.COLOR_BGR2LAB
    )[0, 0].astype(float)

    def lab_distance(image):
        patch = np.median(image[655:665, 1000:1040], axis=(0, 1)).astype(np.uint8)
        patch_lab = cv2.cvtColor(np.uint8([[patch]]), cv2.COLOR_BGR2LAB)[0, 0].astype(float)
        return float(np.linalg.norm(patch_lab - target_lab))

    assert lab_distance(corrected) < lab_distance(cast) * 0.5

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


@pytest.mark.asyncio
async def test_frontend_v1_compatibility_routes(api_client,monkeypatch):
    import backend.routers.compatibility as compatibility_router

    async def no_llm(messages):
        return {'offline': True, 'message': messages[0]['content']}

    monkeypatch.setattr(compatibility_router, 'route_message', no_llm)

    inbound = await api_client.post('/api/v1/whatsapp/member/inbound', json={
        'craftId': 'pochampally-ikat',
        'senderPhone': '+919848011212',
        'messageType': 'batch_submit',
        'text': 'Batch of 12 silk dupattas ready',
    })
    assert inbound.status_code == 200, inbound.text
    assert inbound.json()['accepted'] is True
    assert inbound.json()['entry_hash']

    leader = await api_client.post('/api/v1/whatsapp/leader/decision', json={
        'craftId': 'pochampally-ikat',
        'decision': ' approve ',
        'unitPrice': 3450,
        'quantity': 30,
    })
    assert leader.status_code == 200, leader.text
    assert leader.json()['status'] == 'CONTRACT_LOCKED'

    wrapped_leader = await api_client.post('/api/v1/whatsapp/leader/decision', json={
        'method': 'POST',
        'body': {
            'craftId': 'pochampally-ikat',
            'decision': 'COUNTER',
            'unitPrice': 3500,
            'quantity': 30,
        },
    })
    assert wrapped_leader.status_code == 200, wrapped_leader.text
    assert wrapped_leader.json()['decision'] == 'COUNTER'

    invalid_wrapped_leader = await api_client.post('/api/v1/whatsapp/leader/decision', json={
        'method': 'POST',
        'body': {'decision': 'DECLINE'},
    })
    assert invalid_wrapped_leader.status_code == 422

    pricing = await api_client.post('/api/v1/aiml/pricing/oracle', json={
        'rawMaterialCost': 1150,
        'masterDays': 3,
        'dailyFairWage': 367,
        'hiddenHouseholdLabor': 450,
        'includeHiddenLabor': True,
        'wholesaleMarginSpread': 300,
        'retailToWholesaleRatio': 2,
    })
    assert pricing.status_code == 200, pricing.text
    assert pricing.json()['floor'] > 0

    catalog = await api_client.post('/api/v1/ondc/catalog/generate', json={
        'itemId': 'SHG-BAG-001',
        'fairPriceFloorInr': 79,
    })
    assert catalog.status_code == 200, catalog.text
    assert catalog.json()['listing_status'] == 'FLOOR_PROTECTED'

    order = await api_client.post('/api/v1/ondc/orders/intake', json={
        'itemId': 'SHG-BAG-001',
        'quantity': 500,
        'lockedUnitPrice': 79,
        'triggerClusterSwarm': True,
        'committedUnits': 108,
        'availableWomen': 5,
        'memberCapacities': [
            {'id': 'member-1', 'name': 'Member 1', 'weeklyCapacity': 12, 'available': True},
            {'id': 'member-2', 'name': 'Member 2', 'weeklyCapacity': 12, 'available': True},
            {'id': 'member-3', 'name': 'Member 3', 'weeklyCapacity': 12, 'available': True},
            {'id': 'member-4', 'name': 'Member 4', 'weeklyCapacity': 12, 'available': True},
            {'id': 'member-5', 'name': 'Member 5', 'weeklyCapacity': 12, 'available': True},
        ],
        'catalogItems': [
            {'id': 'SHG-BAG-001', 'name': 'Cotton Tote', 'priceInr': 79, 'availableQty': 72, 'active': True},
        ],
    })
    assert order.status_code == 200, order.text
    assert order.json()['routing_mode'] == 'CLUSTER_SWARM'
    assert order.json()['entry_hash']
    assert order.json()['allocation_status'] == 'AWAITING_PEER_CAPACITY'
    assert order.json()['auto_paused'] is True
    bulk_ledger = await api_client.get(f"/api/v1/db/shg/{order.json()['order_id']}/ledger")
    assert bulk_ledger.status_code == 200, bulk_ledger.text
    bulk_snapshot = bulk_ledger.json()['order']
    assert bulk_snapshot['unit_price_inr'] == 79
    assert bulk_snapshot['status'] == 'AWAITING_CLUSTER_CAPACITY'
    assert sum(row['units'] for row in bulk_snapshot['allocations']) == 0

    single_shg_order = await api_client.post('/api/v1/ondc/orders/intake', json={
        'itemId': 'SHG-BAG-001',
        'quantity': 40,
        'lockedUnitPrice': 79,
        'triggerClusterSwarm': False,
        'availableWomen': 5,
        'memberCapacities': [
            {'id': f'member-{index}', 'name': f'Member {index}', 'weeklyCapacity': 12, 'available': True}
            for index in range(1, 6)
        ],
    })
    assert single_shg_order.status_code == 200, single_shg_order.text
    assert single_shg_order.json()['routing_mode'] == 'DIRECT'
    assert single_shg_order.json()['allocation_status'] == 'ALLOCATED'
    assert single_shg_order.json()['entry_hash']
    assert single_shg_order.json()['auto_paused'] is False
    single_ledger = await api_client.get(
        f"/api/v1/db/shg/{single_shg_order.json()['order_id']}/ledger"
    )
    assert single_ledger.status_code == 200, single_ledger.text
    assert sum(row['units'] for row in single_ledger.json()['order']['allocations']) == 40

    negotiation = await api_client.post('/api/v1/aiml/negotiator/evaluate', json={
        'craftId': 'pochampally-ikat',
        'offerText': 'Need 20 dupattas at Rs. 1600 in 14 days',
        'lockedFloor': 2900,
        'recommendedWholesale': 3450,
    })
    assert negotiation.status_code == 200, negotiation.text
    assert negotiation.json()['nextState'] == 'LOWBALL_BLOCKED'
    assert negotiation.json()['proposal']['unitPrice'] == 3450
    rejected_dispatch = await api_client.post('/api/v1/whatsapp/leader/decision', json={
        'orderId': 'agent-pochampally-ikat',
        'craftId': 'pochampally-ikat',
        'decision': 'REQUEST_APPROVAL',
        'unitPrice': 3450,
        'quantity': 20,
    })
    assert rejected_dispatch.status_code == 409
    assert 'valid dealer offer' in rejected_dispatch.text

    crafts = await api_client.get('/api/v1/db/crafts')
    assert crafts.status_code == 200, crafts.text
    assert len(crafts.json()) == 5


@pytest.mark.asyncio
async def test_agent_orchestration_persists_pricing_negotiation_and_capacity(api_client, monkeypatch):
    import backend.routers.compatibility as compatibility_router

    async def no_llm(_):
        return {'offline': True}

    monkeypatch.setattr(compatibility_router, 'route_message', no_llm)
    order_id = 'agent-test-craft'
    pricing_inputs = {
        'rawMaterialCost': 1000,
        'masterDays': 2,
        'dailyFairWage': 300,
        'hiddenHouseholdLabor': 200,
        'includeHiddenLabor': True,
        'wholesaleMarginSpread': 100,
        'retailToWholesaleRatio': 1.5,
    }

    pricing = await api_client.post('/api/v1/aiml/pricing/oracle', json={
        **pricing_inputs,
        'craftId': 'test-craft',
        'orderId': order_id,
    })
    assert pricing.status_code == 200, pricing.text
    assert pricing.json()['floor'] == 1800
    assert pricing.json()['retail'] == 2850
    repeated_pricing = await api_client.post('/api/v1/aiml/pricing/oracle', json={
        **pricing_inputs,
        'craftId': 'test-craft',
        'orderId': order_id,
    })
    assert repeated_pricing.status_code == 200, repeated_pricing.text
    assert repeated_pricing.json()['entry_hash'] == pricing.json()['entry_hash']

    negotiation = await api_client.post('/api/v1/aiml/negotiator/evaluate', json={
        'craftId': 'test-craft',
        'orderId': order_id,
        'offerText': 'Need 20 bags in 14 days at ₹1,900',
        'pricingInputs': pricing_inputs,
        'advancePercent': 25,
        'makerProceedsShare': 82,
        'defaultOrderQty': 20,
    })
    assert negotiation.status_code == 200, negotiation.text
    body = negotiation.json()
    assert body['nextState'] == 'SWARM_QUOTED'
    assert body['model_status'] == 'unavailable'
    assert sum(row['units'] for row in body['proposal']['clusterSplit']) == 20
    assert body['proposal']['advancePercent'] == 25

    dispatch = await api_client.post('/api/v1/whatsapp/leader/decision', json={
        'orderId': order_id,
        'craftId': 'test-craft',
        'decision': 'REQUEST_APPROVAL',
        'unitPrice': 1900,
        'quantity': 20,
    })
    assert dispatch.status_code == 200, dispatch.text

    approval = await api_client.post('/api/v1/whatsapp/leader/decision', json={
        'orderId': order_id,
        'craftId': 'test-craft',
        'decision': 'APPROVE',
        'unitPrice': 1900,
        'quantity': 20,
    })
    assert approval.status_code == 200, approval.text

    snapshot = await api_client.get(f'/api/v1/db/shg/{order_id}/ledger')
    assert snapshot.status_code == 200, snapshot.text
    persisted = snapshot.json()
    assert persisted['order']['status'] == 'CONTRACT_LOCKED'
    assert sum(row['units'] for row in persisted['order']['allocations']) == 20
    assert len(persisted['ledger']) >= 4


@pytest.mark.asyncio
async def test_agent_orchestration_rejects_unallocatable_offer(api_client):
    response = await api_client.post('/api/v1/aiml/negotiator/evaluate', json={
        'craftId': 'test-craft',
        'orderId': 'agent-over-capacity',
        'offerText': 'Need 700 bags',
        'lockedFloor': 100,
        'recommendedWholesale': 120,
    })
    assert response.status_code == 409, response.text


@pytest.mark.asyncio
async def test_pwa_backend_routes(api_client):
    voice = await api_client.post('/api/v1/pwa/voice/classify', json={'text': 'ನನ್ನ ಕೆಲಸ ready'})
    assert voice.status_code == 200, voice.text
    assert voice.json()['language'] == 'Kannada'

    rescue = await api_client.post('/api/v1/pwa/rescue/report-shortfall', json={
        'orderId': 'api-order',
        'memberId': 'sunita',
        'deliverableBags': 85,
        'unusedClothMeters': 10,
        'reason': 'Family emergency',
    })
    assert rescue.status_code == 200, rescue.text
    assert rescue.json()['deficit_qty'] == 15

    qa = await api_client.post('/api/v1/pwa/qa/verdict', json={
        'orderId': 'api-order',
        'memberId': 'kavya',
        'verdict': 'REQUEST_REWORK',
        'fixerId': 'meena',
    })
    assert qa.status_code == 200, qa.text
    assert qa.json()['status'] == 'REWORK_RECOMMENDED'

    ledger = await api_client.post('/api/v1/pwa/ledger/entry', json={
        'orderId': 'api-order',
        'entryType': 'ADJUSTMENT',
        'amountPaise': -45000,
        'description': 'Local cloth transport adjustment',
        'voiceTranscript': 'Paid for the mandi pickup',
    })
    assert ledger.status_code == 200, ledger.text
    assert ledger.json()['entry_hash']


@pytest.mark.asyncio
async def test_vision_calibration_upload_normalizes_each_mode(api_client):
    for mode in ('raw', 'opencv', 'isolate'):
        response = await api_client.post(
            '/api/v1/aiml/vision/calibrate',
            data={'mode': mode, 'craftId': 'pochampally-ikat'},
            files={'file': ('sample.png', banknote_image_bytes(), 'image/png')},
        )
        assert response.status_code == 200, response.text
        result = response.json()
        assert result['accepted'] is True
        assert result['mode'] == mode
        assert result['status'] == 'NORMALIZED'
        assert len(result['entry_hash']) == 64
        assert result['raw_url'].endswith('.png')
        assert result['normalized_url'].endswith('.png')

        normalized_path = result['normalized_url'].split('/uploads', 1)[1]
        normalized_response = await api_client.get(f'/uploads{normalized_path}')
        assert normalized_response.status_code == 200
        with Image.open(io.BytesIO(normalized_response.content)) as normalized:
            assert normalized.size == (518, 518)
        if mode != 'raw':
            assert result['color_reference'] == 'inr_banknote'
            assert result['reference_denomination'] == '100'
            assert result['reference_box'] is not None

    marked_note = await api_client.post(
        '/api/v1/aiml/vision/calibrate',
        data={
            'mode': 'opencv',
            'craftId': 'pochampally-ikat',
            'referenceBoxLeft': '74',
            'referenceBoxTop': '71',
            'referenceBoxWidth': '20',
            'referenceBoxHeight': '12',
            'referenceDenomination': '100',
        },
        files={'file': ('marked-note.png', banknote_image_bytes(), 'image/png')},
    )
    assert marked_note.status_code == 200, marked_note.text
    assert marked_note.json()['reference_denomination'] == '100'

    ledger = await api_client.get('/api/ledger/demo-500-tote')
    assert ledger.status_code == 200, ledger.text
    assert sum(entry['entry_type'] == 'VISION_CALIBRATION' for entry in ledger.json()) == 4

    invalid = await api_client.post(
        '/api/v1/aiml/vision/calibrate',
        data={'mode': 'opencv', 'craftId': 'pochampally-ikat'},
        files={'file': ('not-an-image.txt', b'not an image', 'text/plain')},
    )
    assert invalid.status_code == 422

    missing_reference = await api_client.post(
        '/api/v1/aiml/vision/calibrate',
        data={'mode': 'opencv', 'craftId': 'pochampally-ikat'},
        files={'file': ('no-note.png', image_bytes(), 'image/png')},
    )
    assert missing_reference.status_code == 422

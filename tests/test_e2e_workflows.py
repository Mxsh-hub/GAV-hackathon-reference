from backend.services.costing import calculate_true_cost,counter_offers
from backend.services.allocator import route_deficit
from backend.services.payout import rework_split,export_is_unlocked
from backend.services.bom_audit import variance
from backend.llm import normalize_name,normalize_rupee_fields,TOOLS,SYSTEM_PROMPT
from backend.models import LEDGER_TRIGGER_DDL
from PIL import Image
import io
import pytest

def test_fairprice_uses_integer_paise():
    r=calculate_true_cost(500,4500,40,9000,8,700,80000,6,0,2700000)
    assert isinstance(r['true_floor_paise'],int)
    assert r['true_floor_paise']>r['buyer_offer_paise']
    assert counter_offers(3950000,2700000,500)[0]['price_paise']==3950000
def test_partial_rescue_routes_remaining():
    r=route_deficit(15,[{'id':'kavya','spare_capacity':8},{'id':'meena','spare_capacity':7}],{'kavya':8,'meena':7})
    assert r=={'routing':{'kavya':8,'meena':7},'deficit_qty':0,'state':'READY_FOR_LEADER'}
def test_rework_split_exact_integer(): assert rework_split(10001)==(7000,3001)
def test_ledger_trigger_and_quorum_gate_source_contract():
    assert 'BEFORE UPDATE OR DELETE ON ledger_entries' in LEDGER_TRIGGER_DDL
    assert 'append-only' in LEDGER_TRIGGER_DDL
    assert not export_is_unlocked('PAUSED_DISPUTE')
    assert not export_is_unlocked('LOCKED')
    assert export_is_unlocked('UNLOCKED')
def test_bom_variance_review():
    r=variance(1950000,1100000); assert r['variance_status']=='VARIANCE_REVIEW' and round(r['variance_pct'])==77
def test_name_and_rupee_normalization():
    assert normalize_name('सुनीता दीदी')=='sunita'
    assert normalize_name('काव्या जी')=='kavya'
    assert normalize_name('मीना ji')=='meena'
    assert normalize_name('प्रिया didi')=='priya'
    assert normalize_name('आशा')=='asha'
    converted=normalize_rupee_fields({'buyer_offer_inr':27000,'material_per_unit':45,'overhead_per_unit':2.5,'hourly_wage_floor':90})
    assert converted=={'buyer_offer_paise':2700000,'material_per_unit_paise':4500,'overhead_per_unit_paise':250,'hourly_wage_floor_paise':9000}
def test_llm_exact_trained_tools_are_loaded():
    expected={'calculate_true_cost','report_member_delay','find_available_peers','send_peer_whatsapp_offer','record_peer_acceptance','submit_first_two_sample','log_rework_split','audit_bom_expense','initiate_voice_payout_quorum','record_quorum_vote'}
    assert {t['function']['name'] for t in TOOLS}==expected
    assert 'Never do arithmetic' in SYSTEM_PROMPT
def test_image_normalization_preserves_aspect_on_fixed_canvas():
    pytest.importorskip('cv2')
    from backend.services.image_normalizer import normalize_product_photo
    buf=io.BytesIO(); Image.new('RGB',(240,180),(210,190,170)).save(buf,format='JPEG')
    result=normalize_product_photo(buf.getvalue())
    assert result['image'].size==(518,518)
    assert not result['white_balance_applied'] and result['clahe_applied']
    assert result['image'].getpixel((259, 10))==(128,128,128)

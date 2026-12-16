def calculate_true_cost(qty: int, material_per_unit: int, stitch_mins_per_unit: int,
                        hourly_wage_floor: int, waste_pct: float = 8,
                        overhead_per_unit: int = 0, transport: int = 0,
                        leader_fee_pct: float = 6, target_margin_pct: float = 0,
                        buyer_offer: int = 0) -> dict:
    """All monetary inputs and outputs are integer paise."""
    if qty <= 0: raise ValueError('qty must be positive')
    wage = (hourly_wage_floor * stitch_mins_per_unit + 59) // 60
    material = (material_per_unit * (10000 + int(round(waste_pct * 100))) + 9999) // 10000
    direct = (material + wage + overhead_per_unit) * qty + transport
    leader_fee = (direct * int(leader_fee_pct * 100) + 9999) // 10000
    base = direct + leader_fee
    floor = (base * (10000 + int(target_margin_pct * 100)) + 9999) // 10000
    offer_total = buyer_offer * qty if buyer_offer < 100000 else buyer_offer
    return {'qty':qty,'material_per_unit_paise':material,'wage_per_unit_paise':wage,
            'overhead_per_unit_paise':overhead_per_unit,'transport_paise':transport,
            'leader_fee_paise':leader_fee,'true_floor_paise':floor,
            'buyer_offer_paise':offer_total,'loss_at_buyer_offer_paise':offer_total-floor}

def counter_offers(floor_paise: int, buyer_paise: int, requested_qty: int) -> list[dict]:
    per_unit = max(1, (floor_paise + requested_qty - 1)//requested_qty)
    reduced = max(1, buyer_paise // per_unit)
    return [{'option':'A','description':'Full specification at fair cost','quantity':requested_qty,'price_paise':floor_paise},
            {'option':'B','description':'Reduced quantity, preserving member wage','quantity':reduced,'price_paise':buyer_paise},
            {'option':'C','description':'Lighter GSM fabric at buyer budget','quantity':requested_qty,'price_paise':buyer_paise}]

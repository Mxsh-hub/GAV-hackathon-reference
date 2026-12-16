import re
from typing import Any


CRAFT_CATALOG: list[dict[str, Any]] = [
    {
        'id': 'pochampally-ikat',
        'craftName': 'Pochampally Telia Rumal Silk Dupatta',
        'shortName': 'Pochampally Ikat',
        'category': 'Handloom',
        'giCode': 'GI-004-TG',
        'giTag': 'GI-004-TG · Pochampally Ikat',
        'originCity': 'Telangana',
        'clusterLocation': 'Bhoodan Pochampally, Telangana',
        'makerProceedsShare': 94,
        'unitLabel': 'dupatta',
        'moq': 10,
        'defaultOrderQty': 30,
        'leadTimeDays': 14,
        'conciseSummary': 'Double-ikat mulberry silk treated with castor oil and natural alizarin dyes on pit looms.',
        'personas': {
            'member': {
                'name': 'Ramaiah Koli',
                'roleLabel': 'SHG Member · Master Weaver',
                'phone': '+91 98480 11212',
                'location': 'Pochampally Cluster',
                'language': 'Telugu',
            },
            'leader': {
                'name': 'Padma Devi',
                'roleLabel': 'SHG Leader · Cluster President',
                'phone': '+91 98480 44009',
                'location': 'Pochampally Handloom SHG',
                'language': 'Telugu / English',
            },
            'dealer': {
                'name': 'Arjun Mehta',
                'roleLabel': 'B2B Dealer · LoomCraft Retail',
                'phone': '+91 98204 77100',
                'location': 'Mumbai Procurement',
                'language': 'English',
            },
        },
        'vision': {
            'scaleFactor': '14.4 px/mm',
            'whiteBalanceShift': '-1,380K → D65 Daylight',
            'dimensions': '245 × 92 cm',
            'craftMetric': '120 EPI × 110 PPI Double Ikat',
            'provenanceTerms': [
                {'dialectTerm': 'Telia Rumal', 'script': 'తేలియా రుమాలు', 'giRecord': 'GI-004-TG §3.2', 'meaning': 'Castor oil & sweet-ash yarn pre-treatment before natural dyeing'},
                {'dialectTerm': 'Chitiki', 'script': 'చిటికి', 'giRecord': 'GI-004-TG §4.1', 'meaning': 'Hand-tied warp and weft resist bundles forming geometric grids'},
                {'dialectTerm': 'Amudam Noone', 'script': 'ఆముదం నూనె', 'giRecord': 'GI-004-TG §2.4', 'meaning': 'Cold-pressed castor oil bath yielding deep crimson permanence'},
            ],
        },
        'pricing': {
            'localTraderOffer': 1750,
            'rawMaterial': 1150,
            'rawMaterialLabel': 'Mulberry Silk + Natural Alizarin Dyes',
            'hiddenHouseholdLabor': 650,
            'hiddenHouseholdLabel': '18h Yarn Winding & Chitiki Tie-Dyeing',
            'defaultMasterDays': 3,
            'defaultDailyWage': 367,
            'walkAwayFloor': 2901,
            'recommendedWholesale': 3450,
            'recommendedRetail': 5400,
        },
        'swarm': {
            'singleMemberWeeklyCapacity': 2,
            'advanceRequiredPercent': 35,
            'peers': [
                {'id': 'P1', 'name': 'Lakshmaniah V.', 'distance': '120m', 'weeklyCapacity': 2},
                {'id': 'P2', 'name': 'Suresh Looms', 'distance': '250m', 'weeklyCapacity': 3},
                {'id': 'P3', 'name': 'Narsimha Handlooms', 'distance': '400m', 'weeklyCapacity': 2},
                {'id': 'P4', 'name': 'Malleshwaram Co.', 'distance': '600m', 'weeklyCapacity': 3},
            ],
        },
    },
    {
        'id': 'moradabad-brass',
        'craftName': 'Marori Nakashi Engraved Brass Urli',
        'shortName': 'Moradabad Brass',
        'category': 'Metal Craft',
        'giCode': 'GI-119-UP',
        'giTag': 'GI-119-UP · Moradabad Metal Craft',
        'originCity': 'Uttar Pradesh',
        'clusterLocation': 'Peetal Nagri, Moradabad',
        'makerProceedsShare': 93,
        'unitLabel': 'urli',
        'moq': 12,
        'defaultOrderQty': 24,
        'leadTimeDays': 14,
        'conciseSummary': '4.2 kg solid sand-cast brass vessel hand-chiseled with fine Marori floral engraving.',
        'personas': {
            'member': {
                'name': 'Ustad Farooq Ahmad',
                'roleLabel': 'SHG Member · Master Engraver',
                'phone': '+91 98370 22910',
                'location': 'Peetal Nagri',
                'language': 'Hindi / Urdu',
            },
            'leader': {
                'name': 'Zoya Ahmad',
                'roleLabel': 'SHG Leader · Craft Coordinator',
                'phone': '+91 98370 88412',
                'location': 'Peetal Nagri SHG',
                'language': 'Hindi / English',
            },
            'dealer': {
                'name': 'Ritu Kapoor',
                'roleLabel': 'B2B Dealer · Casa India Home',
                'phone': '+91 98111 65020',
                'location': 'New Delhi Procurement',
                'language': 'English',
            },
        },
        'vision': {
            'scaleFactor': '11.8 px/mm',
            'whiteBalanceShift': '-950K → Specular Normalized',
            'dimensions': '34 cm Ø × 14 cm (4.2 kg)',
            'craftMetric': '0.8 mm Hand-Chisel Depth',
            'provenanceTerms': [
                {'dialectTerm': 'Marori Nakashi', 'script': 'मरोड़ी नक्काशी', 'giRecord': 'GI-119-UP §4.3', 'meaning': 'Continuous floral creeper motifs carved freehand without stencils'},
                {'dialectTerm': 'Qalam & Hathaudi', 'script': 'कलम और हथौड़ी', 'giRecord': 'GI-119-UP §2.1', 'meaning': 'Tempered steel micro-chisels leaving authentic hand-tool facets'},
                {'dialectTerm': 'Thos Peetal', 'script': 'ठोस पीतल', 'giRecord': 'GI-119-UP §1.8', 'meaning': 'Heavy-gauge virgin brass alloy sand-cast in Moradabad'},
            ],
        },
        'pricing': {
            'localTraderOffer': 2100,
            'rawMaterial': 1680,
            'rawMaterialLabel': '4.2 kg Virgin Brass Ingot + Lacquer',
            'hiddenHouseholdLabor': 450,
            'hiddenHouseholdLabel': 'Sand-Mold Prep, Firing & Hand Buffing',
            'defaultMasterDays': 5,
            'defaultDailyWage': 280,
            'walkAwayFloor': 3530,
            'recommendedWholesale': 4200,
            'recommendedRetail': 6800,
        },
        'swarm': {
            'singleMemberWeeklyCapacity': 3,
            'advanceRequiredPercent': 40,
            'peers': [
                {'id': 'M1', 'name': 'Haji Rashid Engravers', 'distance': '80m', 'weeklyCapacity': 3},
                {'id': 'M2', 'name': 'Salim Brothers Foundry', 'distance': '190m', 'weeklyCapacity': 4},
                {'id': 'M3', 'name': 'Iqbal Nakashi Karkhana', 'distance': '310m', 'weeklyCapacity': 3},
            ],
        },
    },
    {
        'id': 'channapatna-toys',
        'craftName': 'Channapatna Lac Heritage Train Set',
        'shortName': 'Channapatna Toys',
        'category': 'Wood & Lac',
        'giCode': 'GI-023-KA',
        'giTag': 'GI-023-KA · Channapatna Toys',
        'originCity': 'Karnataka',
        'clusterLocation': 'Channapatna, Ramanagara',
        'makerProceedsShare': 95,
        'unitLabel': 'set',
        'moq': 20,
        'defaultOrderQty': 60,
        'leadTimeDays': 12,
        'conciseSummary': 'Non-toxic seasoned Wrightia wood turned by hand and sealed with vegetable-dyed natural lac.',
        'personas': {
            'member': {
                'name': 'Nanjundaiah M.',
                'roleLabel': 'SHG Member · Wood Turner',
                'phone': '+91 99001 53118',
                'location': 'Channapatna',
                'language': 'Kannada',
            },
            'leader': {
                'name': 'Kavitha Gowda',
                'roleLabel': 'SHG Leader · Women’s Guild',
                'phone': '+91 99001 77420',
                'location': 'Neelambika SHG',
                'language': 'Kannada / English',
            },
            'dealer': {
                'name': 'Vikram Rao',
                'roleLabel': 'B2B Dealer · KinderKraft Stores',
                'phone': '+91 98450 31090',
                'location': 'Bengaluru Procurement',
                'language': 'English',
            },
        },
        'vision': {
            'scaleFactor': '15.1 px/mm',
            'whiteBalanceShift': '-820K → True Vegetable Pigment',
            'dimensions': '42 × 11 cm (14 pieces)',
            'craftMetric': '98.4% Natural Lac Gloss',
            'provenanceTerms': [
                {'dialectTerm': 'Aale Mara', 'script': 'ಆಲೆಮರ', 'giRecord': 'GI-023-KA §2.1', 'meaning': 'Fine-grained ivory wood seasoned 6 months to prevent cracking'},
                {'dialectTerm': 'Aragu & Arishina', 'script': 'ಅರಗು ಮತ್ತು ಅರಿಶಿನ', 'giRecord': 'GI-023-KA §3.4', 'meaning': 'Food-grade shellac fused with turmeric, indigo & kumkum dyes'},
                {'dialectTerm': 'Taalegari Polish', 'script': 'ತಾಳೆಗರಿ ಪಾಲಿಶ್', 'giRecord': 'GI-023-KA §4.2', 'meaning': 'Screw-pine leaf friction seals natural lacquer with zero synthetic varnish'},
            ],
        },
        'pricing': {
            'localTraderOffer': 550,
            'rawMaterial': 320,
            'rawMaterialLabel': 'Seasoned Ivory Wood + Shellac & Veg Dyes',
            'hiddenHouseholdLabor': 240,
            'hiddenHouseholdLabel': 'Wood Seasoning, Lac Mixing & Leaf Buffing',
            'defaultMasterDays': 1,
            'defaultDailyWage': 420,
            'walkAwayFloor': 980,
            'recommendedWholesale': 1250,
            'recommendedRetail': 2150,
        },
        'swarm': {
            'singleMemberWeeklyCapacity': 10,
            'advanceRequiredPercent': 30,
            'peers': [
                {'id': 'C1', 'name': 'Kaveri Lacware SHG', 'distance': '95m', 'weeklyCapacity': 12},
                {'id': 'C2', 'name': 'Siddaramaiah Wood Craft', 'distance': '210m', 'weeklyCapacity': 10},
                {'id': 'C3', 'name': 'Neelambika Artisan Unit', 'distance': '340m', 'weeklyCapacity': 15},
            ],
        },
    },
]

CRAFT_BY_ID = {c['id']: c for c in CRAFT_CATALOG}


def get_craft(craft_id: str | None) -> dict[str, Any]:
    return CRAFT_BY_ID.get(craft_id or '', CRAFT_CATALOG[0])


def compute_pricing_tiers(
    raw_material_cost: float,
    master_days: float,
    daily_fair_wage: float,
    hidden_household_labor: float = 0,
    include_hidden_labor: bool = True,
    wholesale_margin_spread: float = 550,
    retail_to_wholesale_ratio: float = 1.56,
) -> dict[str, int]:
    master_labor_total = max(0, int(round(master_days * daily_fair_wage)))
    hidden = max(0, int(round(hidden_household_labor))) if include_hidden_labor else 0
    floor = max(0, int(round(raw_material_cost)) + master_labor_total + hidden)
    wholesale = int(round(floor + max(0, wholesale_margin_spread)))
    retail = int(round(wholesale * max(1.0, retail_to_wholesale_ratio)))
    return {
        'floor': floor,
        'wholesale': wholesale,
        'retail': retail,
        'masterLaborTotal': master_labor_total,
    }


def parse_dealer_offer_text(text: str, default_quantity: int, default_deadline_days: int = 14) -> dict[str, Any]:
    qty_match = re.search(r'(\d+)\s*(?:units?|pcs|pieces?|sets?|dupattas?|urlis?)', text, re.I)
    price_match = re.search(r'(?:₹|rs\.?|inr)\s*([\d,]+)', text, re.I)
    days_match = re.search(r'(\d+)\s*days?', text, re.I)

    quantity = max(1, int(qty_match.group(1))) if qty_match else default_quantity
    deadline_days = max(5, int(days_match.group(1))) if days_match else default_deadline_days
    offered_unit_price = int(price_match.group(1).replace(',', '')) if price_match else None
    refuses_advance = bool(re.search(r'no advance|without advance|zero advance|0% advance', text, re.I))
    asks_custom_or_variance = bool(re.search(r'custom dye|variation|defect|uniform|consistent|shade', text, re.I))
    return {
        'quantity': quantity,
        'deadlineDays': deadline_days,
        'offeredUnitPrice': offered_unit_price,
        'refusesAdvance': refuses_advance,
        'asksCustomOrVariance': asks_custom_or_variance,
    }


def compute_cluster_split(craft: dict[str, Any], quantity: int, unit_price: int) -> list[dict[str, Any]]:
    single_cap = int(craft['swarm']['singleMemberWeeklyCapacity'])
    direct_ratio = float(craft['makerProceedsShare']) / 100.0
    prefix = craft['id'][:3].upper()
    member_name = craft['personas']['member']['name']

    if quantity <= single_cap * 2:
        return [
            {
                'householdName': f'{member_name} (Primary)',
                'distance': 'Origin Workshop',
                'units': quantity,
                'makerQrId': f'SUTRA-{prefix}-01',
                'sharePercent': 100,
                'payoutInr': int(round(quantity * unit_price * direct_ratio)),
                'isPrimary': True,
            }
        ]

    households = [
        {'name': f'{member_name} (Primary)', 'distance': 'Origin Node', 'isPrimary': True},
        *[{'name': p['name'], 'distance': p['distance'], 'isPrimary': False} for p in craft['swarm']['peers']],
    ]
    base_each = quantity // len(households)
    remainder = quantity % len(households)
    out = []
    for idx, h in enumerate(households):
        units = base_each + (1 if remainder > 0 else 0)
        if remainder > 0:
            remainder -= 1
        out.append({
            'householdName': h['name'],
            'distance': h['distance'],
            'units': units,
            'makerQrId': f'SUTRA-{prefix}-0{idx + 1}',
            'sharePercent': int(round((units / max(1, quantity)) * 100)),
            'payoutInr': int(round(units * unit_price * direct_ratio)),
            'isPrimary': h['isPrimary'],
        })
    return out


def _fmt_inr(amount: int) -> str:
    return f'{amount:,}'


def evaluate_dealer_offer(
    craft_id: str,
    offer_text: str,
    locked_floor: int | None = None,
    recommended_wholesale: int | None = None,
    current_proposal: dict[str, Any] | None = None,
    preset: str | None = None,
) -> dict[str, Any]:
    craft = get_craft(craft_id)
    floor = int(locked_floor if locked_floor is not None else craft['pricing']['walkAwayFloor'])
    wholesale = int(recommended_wholesale if recommended_wholesale is not None else craft['pricing']['recommendedWholesale'])
    adv_pct = int(craft['swarm']['advanceRequiredPercent'])
    base_proposal = dict(current_proposal or {})
    parsed = parse_dealer_offer_text(offer_text, int(craft['defaultOrderQty']), 14)

    quantity = parsed['quantity']
    deadline_days = parsed['deadlineDays']
    is_lowball = (
        preset == 'lowball'
        or (parsed['offeredUnitPrice'] is not None and parsed['offeredUnitPrice'] < floor)
        or parsed['refusesAdvance']
    )

    if preset == 'custom-dye' or (not is_lowball and parsed['asksCustomOrVariance']):
        quantity = int(base_proposal.get('quantity') or craft['defaultOrderQty'])
        deadline_days = max(14, int(base_proposal.get('deadlineDays') or 14))
        unit_price = wholesale
        total_value = quantity * unit_price
        advance_amount = int(round(total_value * (adv_pct / 100.0)))
        cluster_split = compute_cluster_split(craft, quantity, unit_price)
        return {
            'nextState': 'SWARM_QUOTED',
            'actionTag': 'GI Variance Policy',
            'isLowball': False,
            'replyText': (
                f"Natural {craft['category'].lower()} carries authentic ±3–5% hand-worked variance ({craft['giCode']}). "
                f"Custom dye batches need {deadline_days} days and {adv_pct}% material escrow (₹{_fmt_inr(advance_amount)}). "
                f"Ready to dispatch {quantity} {craft['unitLabel']}s at ₹{_fmt_inr(unit_price)}/unit to SHG Leader {craft['personas']['leader']['name']}."
            ),
            'proposal': {
                'unitPrice': unit_price,
                'quantity': quantity,
                'deadlineDays': deadline_days,
                'advancePercent': adv_pct,
                'advanceAmount': advance_amount,
                'totalValue': total_value,
                'clusterSplit': cluster_split,
                'varianceAccepted': bool(base_proposal.get('varianceAccepted', False)),
                'dealerNote': offer_text[:90],
            },
        }

    if is_lowball:
        if preset == 'lowball':
            quantity = int(craft['defaultOrderQty'])
            deadline_days = 10
        total_value = quantity * wholesale
        advance_amount = int(round(total_value * (adv_pct / 100.0)))
        cluster_split = compute_cluster_split(craft, quantity, wholesale)
        return {
            'nextState': 'LOWBALL_BLOCKED',
            'actionTag': 'Floor Guardrail Active',
            'isLowball': True,
            'replyText': (
                f"Offer declined. Verified cost floor is ₹{_fmt_inr(floor)}/{craft['unitLabel']} "
                f"(including raw materials and household labor). Fair wholesale for {quantity} pcs is "
                f"₹{_fmt_inr(wholesale)}/unit with {adv_pct}% UPI Escrow advance (₹{_fmt_inr(advance_amount)}), "
                f"split across {len(cluster_split)} SHG households for {deadline_days}-day delivery."
            ),
            'proposal': {
                'unitPrice': wholesale,
                'quantity': quantity,
                'deadlineDays': deadline_days,
                'advancePercent': adv_pct,
                'advanceAmount': advance_amount,
                'totalValue': total_value,
                'clusterSplit': cluster_split,
                'varianceAccepted': bool(base_proposal.get('varianceAccepted', False)),
                'dealerNote': offer_text[:90],
            },
        }

    if preset == 'realistic':
        quantity = 45 if craft['id'] == 'channapatna-toys' else 20
        deadline_days = 14

    unit_price = (
        int(parsed['offeredUnitPrice'])
        if parsed['offeredUnitPrice'] is not None and parsed['offeredUnitPrice'] >= floor
        else wholesale
    )
    total_value = quantity * unit_price
    advance_amount = int(round(total_value * (adv_pct / 100.0)))
    cluster_split = compute_cluster_split(craft, quantity, unit_price)
    return {
        'nextState': 'SWARM_QUOTED',
        'actionTag': 'Wholesale Quote Ready',
        'isLowball': False,
        'replyText': (
            f"Quote confirmed: {quantity} {craft['unitLabel']}s @ ₹{_fmt_inr(unit_price)}/unit "
            f"(Total ₹{_fmt_inr(total_value)}). Allocated across {len(cluster_split)} verified SHG household(s) "
            f"for {deadline_days}-day fulfillment with {adv_pct}% advance escrow (₹{_fmt_inr(advance_amount)}). "
            f"Send terms to SHG Leader {craft['personas']['leader']['name']} to lock."
        ),
        'proposal': {
            'unitPrice': unit_price,
            'quantity': quantity,
            'deadlineDays': deadline_days,
            'advancePercent': adv_pct,
            'advanceAmount': advance_amount,
            'totalValue': total_value,
            'clusterSplit': cluster_split,
            'varianceAccepted': bool(base_proposal.get('varianceAccepted', False)),
            'dealerNote': offer_text[:90],
        },
    }


def evaluate_capacity_and_swarm(
    shg_women_count: int = 15,
    weekly_capacity_per_woman: int = 12,
    committed_units: int = 0,
    incoming_order_qty: int = 0,
) -> dict[str, Any]:
    single_shg_capacity = max(1, shg_women_count * weekly_capacity_per_woman)
    total_units_required = max(0, committed_units + incoming_order_qty)
    raw_pct = int(round((total_units_required / single_shg_capacity) * 100))
    utilization_percent = min(100, raw_pct)
    routing_mode = 'CLUSTER_SWARM' if total_units_required > single_shg_capacity else 'SINGLE_SHG_ALLOCATION'
    shgs_required = max(1, (total_units_required + single_shg_capacity - 1) // single_shg_capacity)
    women_engaged = (
        shgs_required * shg_women_count
        if routing_mode == 'CLUSTER_SWARM'
        else min(shg_women_count, max(1, (total_units_required + max(1, weekly_capacity_per_woman) - 1) // max(1, weekly_capacity_per_woman)))
    )
    return {
        'singleShgCapacity': single_shg_capacity,
        'totalUnitsRequired': total_units_required,
        'utilizationPercent': utilization_percent,
        'routingMode': routing_mode,
        'shgsRequired': shgs_required,
        'womenEngaged': women_engaged,
        'listingAutoPaused': raw_pct >= 100,
    }


def build_beckn_catalog_json(
    item_id: str,
    floor_inr: int,
    price_inr: int | None = None,
    available_qty: int = 180,
    shg_name: str = 'Ujala Mahila SHG · Jaipur',
    city_code: str = 'std:0141',
    is_paused: bool = False,
    name: str = 'Handwoven SHG Cotton-Jute Tote Bag',
    short_desc: str = 'Handwoven natural cotton-jute tote with indigo border. Isolated Golden Sample (Engine 3), calibrated via ₹10 note.',
    dimensions_cm: str = '36 × 28 × 12 cm',
    scale_reference: str = 'INR_10_NOTE',
) -> dict[str, Any]:
    safe_price = max(int(price_inr or floor_inr), int(floor_inr))
    provider_slug = re.sub(r'[^A-Z0-9]+', '-', shg_name.upper()).strip('-')[:14] or 'SHG'
    return {
        'context': {
            'domain': 'ONDC:RET16',
            'country': 'IND',
            'city': city_code,
            'action': 'on_search',
            'core_version': '1.2.0',
            'bpp_id': 'sakhiflow-ondc-bridge.sutra.org',
        },
        'message': {
            'catalog': {
                'bpp/providers': [
                    {
                        'id': f'SHG-{provider_slug}',
                        'descriptor': {
                            'name': shg_name,
                            'short_desc': 'Verified Women SHG Producer Collective (eSaras / ONDC Ready)',
                        },
                        'items': [
                            {
                                'id': item_id,
                                'descriptor': {'name': name, 'short_desc': short_desc},
                                'price': {
                                    'currency': 'INR',
                                    'value': str(safe_price),
                                    'fairprice_floor_locked': str(floor_inr),
                                },
                                'quantity': {
                                    'available': {'count': '0' if is_paused else str(available_qty)},
                                    'status': 'AUTO_PAUSED_AT_100_CAPACITY' if is_paused else 'IN_STOCK',
                                },
                                'tags': [
                                    {
                                        'code': 'calibration',
                                        'list': [
                                            {'code': 'reference', 'value': scale_reference},
                                            {'code': 'dimensions_cm', 'value': dimensions_cm},
                                            {'code': 'engine3_golden_sample', 'value': 'ISOLATED_D65_COLOR_CORRECTED'},
                                        ],
                                    }
                                ],
                            }
                        ],
                    }
                ]
            }
        },
    }

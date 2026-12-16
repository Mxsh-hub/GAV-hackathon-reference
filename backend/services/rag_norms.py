from backend.config import settings

NORMS = {
    'state_wage_floor_paise_hour': 6000,
    'mgnrega_wage_floor_paise_day': 26700,
    'cloth_bill_norm_paise': 1100000,
    'cloth_meters_per_bag': 1,
    'leader_fee_pct': 6,
    'material_waste_pct': 8,
    'bom_variance_threshold_pct': 20,
    'rework_maker_pct': 70,
    'rework_fixer_pct': 30,
}

RAG_RULES = [
    {'id': 'wage-floor', 'topic': 'labour wage minimum mgnrega', 'summary': 'State wage floor ₹60/hour; MGNREGA daily floor ₹240-₹267/day.'},
    {'id': 'bom-norm', 'topic': 'cloth material receipt bill variance', 'summary': 'Cotton cloth norm ₹11,000/batch; >20% spike triggers VARIANCE_REVIEW + leader voice explanation.'},
    {'id': 'waste-overhead', 'topic': 'waste cutting overhead leader fee', 'summary': 'Include 8% material waste buffer and 6% transparent SHG leader coordination fee.'},
    {'id': 'rework-split', 'topic': 'qa sample rework 70 30 split', 'summary': 'Day-2 QA rework splits piece wage 70% original maker / 30% rework fixer.'},
]


async def lookup_norms(query: str) -> dict:
    embedding_used = False
    if settings.GEMINI_API_KEY and not settings.MOCK_MODE:
        try:
            from google import genai
            client = genai.Client(api_key=settings.GEMINI_API_KEY)
            client.models.embed_content(model=settings.GEMINI_EMBED_MODEL, contents=query)
            embedding_used = True
        except Exception:
            embedding_used = False

    tokens = set(query.casefold().split())
    matched = [
        rule['summary']
        for rule in RAG_RULES
        if tokens & set(rule['topic'].split())
    ] or [r['summary'] for r in RAG_RULES[:2]]

    out = NORMS.copy()
    out['matched_rules'] = matched
    out['embedding_used'] = embedding_used
    return out

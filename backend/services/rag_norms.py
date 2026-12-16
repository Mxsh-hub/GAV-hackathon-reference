from backend.config import settings
NORMS={'state_wage_floor_paise_hour':6000,'mgnrega_wage_floor_paise_day':26700,'cloth_bill_norm_paise':1100000,'cloth_meters_per_bag':1}
async def lookup_norms(query: str) -> dict:
    if settings.GEMINI_API_KEY and not settings.MOCK_MODE:
        from google import genai
        client=genai.Client(api_key=settings.GEMINI_API_KEY)
        client.models.embed_content(model=settings.GEMINI_EMBED_MODEL,contents=query)
    return NORMS.copy()

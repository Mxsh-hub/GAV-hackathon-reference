from backend.config import settings
async def parse_reference(image_bytes: bytes) -> dict:
    if settings.MOCK_MODE or not settings.GEMINI_API_KEY: return {'product_type':'tote bag','dimensions':'38x42 cm','fabric_gsm':220,'stitch_requirements':'double stitch handles'}
    from google import genai
    from google.genai import types
    import json
    result=genai.Client(api_key=settings.GEMINI_API_KEY).models.generate_content(model=settings.GEMINI_FLASH_MODEL,contents=[types.Part.from_bytes(data=image_bytes,mime_type='image/jpeg'),'Extract product_type, dimensions, fabric_gsm, stitch_requirements as JSON.'],config=types.GenerateContentConfig(response_mime_type='application/json'))
    return json.loads(result.text)

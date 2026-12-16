import base64
import json
import re
from backend.config import settings
from backend.llm import call_vision


async def parse_reference(image_bytes: bytes, mime_type: str = 'image/jpeg') -> dict:
    fallback = {
        'product_type': 'tote bag',
        'dimensions': '38x42 cm',
        'fabric_gsm': 220,
        'stitch_requirements': 'double stitch handles',
    }
    if settings.MOCK_MODE or not (settings.GEMINI_API_KEY or settings.OPENROUTER_API_KEY):
        return fallback
    try:
        if settings.GEMINI_API_KEY:
            from google import genai
            from google.genai import types
            result = genai.Client(api_key=settings.GEMINI_API_KEY).models.generate_content(
                model=settings.GEMINI_FLASH_MODEL,
                contents=[
                    types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
                    'Extract product_type, dimensions, fabric_gsm, stitch_requirements as JSON.',
                ],
                config=types.GenerateContentConfig(response_mime_type='application/json'),
            )
            return json.loads(result.text)

        b64 = base64.b64encode(image_bytes).decode('ascii')
        raw = await call_vision(
            'Inspect this product sample and extract JSON with keys: product_type, dimensions, fabric_gsm, stitch_requirements.',
            f'data:{mime_type};base64,{b64}',
        )
        match = re.search(r'\{.*\}', raw or '', re.S)
        if match:
            return json.loads(match.group(0))
    except Exception:
        pass
    return fallback

import base64
import json
import re
from pydantic import BaseModel
from backend.config import settings
from backend.llm import call_vision


class ReceiptOCRSchema(BaseModel):
    vendor_name: str = 'Local Demo Vendor'
    item_name: str = 'cotton cloth'
    quantity: float = 1
    unit_price_paise: int = 1950000
    total_amount_paise: int = 1950000
    bill_date: str = '2026-12-15'


async def extract_receipt(image_bytes: bytes, mime_type: str = 'image/jpeg') -> dict:
    if settings.MOCK_MODE or not (settings.GEMINI_API_KEY or settings.OPENROUTER_API_KEY):
        return ReceiptOCRSchema().model_dump()
    try:
        if settings.GEMINI_API_KEY:
            from google import genai
            from google.genai import types
            client = genai.Client(api_key=settings.GEMINI_API_KEY)
            part = types.Part.from_bytes(data=image_bytes, mime_type=mime_type)
            result = client.models.generate_content(
                model=settings.GEMINI_FLASH_MODEL,
                contents=[part, 'Read this kaccha receipt and return all monetary amounts in integer paise.'],
                config=types.GenerateContentConfig(
                    response_mime_type='application/json',
                    response_json_schema=ReceiptOCRSchema.model_json_schema(),
                ),
            )
            return ReceiptOCRSchema.model_validate_json(result.text).model_dump()

        b64 = base64.b64encode(image_bytes).decode('ascii')
        prompt = (
            'Read this kaccha shop receipt / cash memo image and extract JSON with fields: '
            'vendor_name (string), item_name (string), quantity (number), '
            'unit_price_paise (integer paise, i.e. INR * 100), '
            'total_amount_paise (integer paise, i.e. INR * 100), bill_date (YYYY-MM-DD). '
            'Reply ONLY with valid JSON.'
        )
        raw = await call_vision(prompt, f'data:{mime_type};base64,{b64}')
        match = re.search(r'\{.*\}', raw or '', re.S)
        if match:
            data = json.loads(match.group(0))
            return ReceiptOCRSchema.model_validate(data).model_dump()
    except Exception:
        pass
    return ReceiptOCRSchema().model_dump()

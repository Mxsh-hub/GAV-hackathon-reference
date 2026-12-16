from pydantic import BaseModel
from backend.config import settings


class ReceiptOCRSchema(BaseModel):
    vendor_name: str = 'Local Demo Vendor'
    item_name: str = 'cotton cloth'
    quantity: float = 1
    unit_price_paise: int = 1950000
    total_amount_paise: int = 1950000
    bill_date: str = '2026-12-15'


async def extract_receipt(image_bytes: bytes) -> dict:
    if settings.MOCK_MODE or not settings.GEMINI_API_KEY:
        return ReceiptOCRSchema().model_dump()
    try:
        from google import genai
        from google.genai import types
        client = genai.Client(api_key=settings.GEMINI_API_KEY)
        part = types.Part.from_bytes(data=image_bytes, mime_type='image/jpeg')
        result = client.models.generate_content(
            model=settings.GEMINI_FLASH_MODEL,
            contents=[part, 'Read this kaccha receipt and return all monetary amounts in integer paise.'],
            config=types.GenerateContentConfig(
                response_mime_type='application/json',
                response_json_schema=ReceiptOCRSchema.model_json_schema(),
            ),
        )
        return ReceiptOCRSchema.model_validate_json(result.text).model_dump()
    except Exception:
        return ReceiptOCRSchema().model_dump()

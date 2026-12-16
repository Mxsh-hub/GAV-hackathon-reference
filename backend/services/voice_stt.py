from backend.config import settings
async def transcribe(audio_bytes: bytes, mime_type: str='audio/ogg') -> str:
    if settings.MOCK_MODE or not settings.GEMINI_API_KEY: return 'Buyer ko 500 tote bags chahiye, offer 27000 rupaye.'
    from google import genai
    from google.genai import types
    result=genai.Client(api_key=settings.GEMINI_API_KEY).models.generate_content(model=settings.GEMINI_FLASH_MODEL,contents=[types.Part.from_bytes(data=audio_bytes,mime_type=mime_type),'Transcribe this Hindi or Hinglish audio accurately.'])
    return result.text or ''

import json
import re
from backend.config import settings
from backend.llm import call_chat_text

HINDI_LATIN_MARKERS = {
    'namaste', 'didi', 'behen', 'behn', 'bhai', 'karo', 'karein', 'kijiye', 'chahiye',
    'rupaye', 'rupee', 'rupaiye', 'kapda', 'kapde', 'hisaab', 'sawaal', 'mera', 'meri',
    'mere', 'nahi', 'nahin', 'haan', 'han', 'theek', 'thik', 'dikhao', 'kholo', 'chalao',
    'banao', 'banaye', 'kitna', 'kitne', 'paisa', 'paise', 'kam', 'zyada', 'jyada', 'daam',
    'bhav', 'sahi', 'galat', 'khata', 'bill', 'bhejo', 'bhej', 'bol', 'bolo', 'sunita',
    'kavya', 'meena', 'priya', 'asha', 'tabiyat', 'kharab', 'madad', 'silai', 'baag',
    'din', 'mein', 'ke', 'ka', 'ki', 'hai', 'hain', 'ho', 'aur', 'par', 'se', 'ko',
}

KANNADA_LATIN_MARKERS = {
    'namaskara', 'nanna', 'namma', 'beku', 'maadi', 'madi', 'ide', 'illa', 'haudu', 'howdu',
    'saaku', 'rupayi', 'batte', 'kelsa', 'kelasa', 'toorisi', 'torisi', 'sari', 'akka',
    'tangi', 'bere', 'eshtu', 'yenu', 'enu', 'hege', 'yavaga', 'dinagalu', 'dina', 'tumba',
    'kammi', 'hechhu', 'lekkha', 'lekka', 'kodi', 'kalsi', 'kalisi', 'banni', 'hogi', 'nodona',
    'nodi', 'heli', 'matte', 'ondhu', 'eradu', 'mooru', 'nalku', 'aidu', 'baggalu', 'channapatna',
}


def classify_text_language(text: str) -> dict:
    clean = (text or '').strip()
    if not clean:
        return {'language': 'English', 'locale': 'en-IN', 'confidence': 0.5, 'method': 'default'}

    if re.search(r'[\u0C80-\u0CFF]', clean):
        return {'language': 'Kannada', 'locale': 'kn-IN', 'confidence': 0.99, 'method': 'script'}
    if re.search(r'[\u0900-\u097F]', clean):
        return {'language': 'Hindi', 'locale': 'hi-IN', 'confidence': 0.99, 'method': 'script'}

    tokens = set(re.findall(r"[a-zA-Z']+", clean.lower()))
    hi_hits = len(tokens & HINDI_LATIN_MARKERS)
    kn_hits = len(tokens & KANNADA_LATIN_MARKERS)

    if kn_hits > hi_hits and kn_hits >= 1:
        return {'language': 'Kannada', 'locale': 'kn-IN', 'confidence': min(0.95, 0.72 + kn_hits * 0.08), 'method': 'lexical'}
    if hi_hits > kn_hits and hi_hits >= 1:
        return {'language': 'Hindi', 'locale': 'hi-IN', 'confidence': min(0.95, 0.72 + hi_hits * 0.08), 'method': 'lexical'}
    return {'language': 'English', 'locale': 'en-IN', 'confidence': 0.85, 'method': 'latin'}


async def classify_text_language_ai(text: str) -> dict:
    heuristic = classify_text_language(text)
    if heuristic['method'] == 'script' or heuristic['confidence'] >= 0.88:
        return heuristic
    if settings.MOCK_MODE or not (settings.GEMINI_API_KEY or settings.OPENROUTER_API_KEY):
        return heuristic
    prompt = (
        'Classify the spoken language of this short user utterance as strictly one of: '
        '"Hindi" (including Hinglish), "Kannada" (including Kanglish), or "English". '
        'Reply ONLY with JSON: {"language":"Hindi|English|Kannada"}.\n'
        f'Text: {text[:400]}'
    )
    raw = await call_chat_text(prompt)
    if raw:
        match = re.search(r'\{.*\}', raw, re.S)
        if match:
            try:
                parsed = json.loads(match.group(0))
                lang = str(parsed.get('language') or '').strip()
                if lang == 'Kannada':
                    return {'language': 'Kannada', 'locale': 'kn-IN', 'confidence': 0.92, 'method': 'ai'}
                if lang == 'Hindi':
                    return {'language': 'Hindi', 'locale': 'hi-IN', 'confidence': 0.92, 'method': 'ai'}
                if lang == 'English':
                    return {'language': 'English', 'locale': 'en-IN', 'confidence': 0.92, 'method': 'ai'}
            except Exception:
                pass
    return heuristic


async def transcribe(audio_bytes: bytes, mime_type: str = 'audio/ogg') -> str:
    res = await transcribe_and_classify(audio_bytes, mime_type=mime_type)
    return res['transcript']


async def transcribe_and_classify(
    audio_bytes: bytes,
    mime_type: str = 'audio/ogg',
    hint_language: str | None = None,
) -> dict:
    if settings.MOCK_MODE or not settings.GEMINI_API_KEY:
        if hint_language == 'Kannada':
            transcript = 'ನಮಸ್ಕಾರ, 500 ಕಾಟನ್ ಬ್ಯಾಗ್‌ಗಳಿಗೆ ₹27,000 ಬಜೆಟ್ ಇದೆ, ದರ ಪರಿಶೀಲಿಸಿ.'
            return {'transcript': transcript, 'language': 'Kannada', 'locale': 'kn-IN', 'method': 'fallback'}
        if hint_language == 'English':
            transcript = 'Check fair price quote for 500 cotton tote bags at ₹27,000 budget.'
            return {'transcript': transcript, 'language': 'English', 'locale': 'en-IN', 'method': 'fallback'}
        transcript = 'Buyer ko 500 tote bags chahiye, offer 27000 rupaye.'
        return {'transcript': transcript, 'language': 'Hindi', 'locale': 'hi-IN', 'method': 'fallback'}

    from google import genai
    from google.genai import types

    prompt = (
        'Transcribe this audio accurately in its original spoken language (Hindi/Hinglish, English, or Kannada). '
        'Do NOT translate into another language. Classify the spoken language as strictly one of '
        '"Hindi", "English", or "Kannada". Return ONLY JSON: '
        '{"transcript":"...","language":"Hindi|English|Kannada"}.'
    )
    result = genai.Client(api_key=settings.GEMINI_API_KEY).models.generate_content(
        model=settings.GEMINI_FLASH_MODEL,
        contents=[types.Part.from_bytes(data=audio_bytes, mime_type=mime_type), prompt],
        config=types.GenerateContentConfig(response_mime_type='application/json'),
    )
    raw = result.text or ''
    try:
        parsed = json.loads(raw)
        transcript = str(parsed.get('transcript') or '').strip()
        lang = str(parsed.get('language') or '').strip()
        if lang not in {'Hindi', 'English', 'Kannada'}:
            classified = classify_text_language(transcript)
            return {'transcript': transcript, **classified}
        locale_map = {'Hindi': 'hi-IN', 'English': 'en-IN', 'Kannada': 'kn-IN'}
        return {
            'transcript': transcript,
            'language': lang,
            'locale': locale_map[lang],
            'confidence': 0.96,
            'method': 'gemini-audio',
        }
    except Exception:
        classified = classify_text_language(raw)
        return {'transcript': raw.strip(), **classified}

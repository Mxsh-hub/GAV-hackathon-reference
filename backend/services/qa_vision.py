import base64
import io
import cv2
import numpy as np
from backend.config import settings
from backend.llm import call_vision


def _localized_fallback_note(similarity: float, locale: str) -> str:
    if locale == 'kn-IN':
        if similarity >= 0.90:
            return 'ಹ್ಯಾಂಡಲ್ ಹೊಲಿಗೆ ಮತ್ತು ಬಣ್ಣದ ಗುಣಮಟ್ಟ ಗೋಲ್ಡನ್ ಮಾದರಿಗೆ ಹೊಂದಿಕೆಯಾಗುತ್ತದೆ. ಅನುಮೋದನೆಗೆ ಸಿದ್ಧವಾಗಿದೆ.'
        return 'ಹ್ಯಾಂಡಲ್ ಹೊಲಿಗೆಯಲ್ಲಿ ಸ್ವಲ್ಪ ವ್ಯತ್ಯಾಸ ಕಂಡುಬಂದಿದೆ; ಅಂಚಿನಲ್ಲಿ ಡಬಲ್ ಸ್ಟಿಚ್ ಪರಿಶೀಲಿಸಿ ಅಥವಾ 70/30 ರಿವರ್ಕ್ ನೀಡಿ.'
    if locale == 'en-IN':
        if similarity >= 0.90:
            return 'Stitch alignment and natural dye tone closely match the Golden Sample. Ready to approve.'
        return 'Handle seam alignment differs slightly from the Golden Sample; inspect double-stitch margin or assign 70/30 rework.'
    if similarity >= 0.90:
        return 'सिलाई और रंग गोल्डन सैंपल से मेल खाते हैं। बैच पास करने के लिए तैयार है।'
    return 'Handle ki silai mein halka farq hai; kinare par double stitch ek baar check kar lijiye ya 70/30 rework dein.'


async def score_and_feedback(golden, sample, locale: str = 'hi-IN') -> dict:
    similarity = None
    try:
        import torch
        from transformers import AutoImageProcessor, AutoModel
        model_id = 'facebook/dinov2-small'
        processor = AutoImageProcessor.from_pretrained(model_id)
        model = AutoModel.from_pretrained(model_id)
        inputs = processor(images=[golden, sample], return_tensors='pt')
        with torch.no_grad():
            features = model(**inputs).last_hidden_state[:, 0]
        similarity = float(torch.nn.functional.cosine_similarity(features[0:1], features[1:2]).item())
    except Exception:
        pass

    if similarity is None:
        # Combine HSV color histogram correlation and structural edge cosine similarity
        def hsv_vector(image):
            arr = cv2.cvtColor(np.asarray(image.convert('RGB')), cv2.COLOR_RGB2HSV)
            hist = cv2.calcHist([arr], [0, 1], None, [32, 32], [0, 180, 0, 256])
            return cv2.normalize(hist, hist).flatten()

        def edge_vector(image):
            gray = cv2.cvtColor(np.asarray(image.convert('RGB').resize((128, 128))), cv2.COLOR_RGB2GRAY)
            edges = cv2.Canny(gray, 50, 150).astype(np.float32)
            pooled = cv2.resize(edges, (16, 16), interpolation=cv2.INTER_AREA).flatten()
            norm = np.linalg.norm(pooled)
            return pooled / norm if norm > 0 else pooled

        hist_sim = float(np.clip((cv2.compareHist(hsv_vector(golden), hsv_vector(sample), cv2.HISTCMP_CORREL) + 1) / 2, 0, 1))
        e1, e2 = edge_vector(golden), edge_vector(sample)
        edge_sim = float(np.clip(np.dot(e1, e2), 0, 1))
        similarity = float(np.clip(0.55 * hist_sim + 0.45 * edge_sim, 0, 1))

    note = _localized_fallback_note(similarity, locale)
    lang_label = {'kn-IN': 'Kannada', 'en-IN': 'English', 'hi-IN': 'Hindi/Hinglish'}.get(locale, 'Hindi/Hinglish')

    if not settings.MOCK_MODE and (settings.GEMINI_API_KEY or settings.OPENROUTER_API_KEY):
        try:
            buf = io.BytesIO()
            sample.convert('RGB').save(buf, format='PNG')
            b64 = base64.b64encode(buf.getvalue()).decode('ascii')
            prompt = (
                f'Inspect this normalized handmade product QA sample (Golden Sample similarity {similarity:.2f}). '
                f'Give one respectful, actionable quality inspection note in {lang_label} (max 2 short sentences).'
            )
            ai_note = await call_vision(prompt, f'data:image/png;base64,{b64}')
            if ai_note and ai_note.strip():
                note = ai_note.strip()[:360]
        except Exception:
            pass

    return {'similarity': round(similarity, 4), 'feedback': note}

from backend.config import settings


async def score_and_feedback(golden, sample) -> dict:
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
        # Lightweight deterministic fallback when optional torch/transformers are unavailable.
        import cv2
        import numpy as np

        def vector(image):
            arr = cv2.cvtColor(np.asarray(image.convert('RGB')), cv2.COLOR_RGB2HSV)
            hist = cv2.calcHist([arr], [0, 1], None, [32, 32], [0, 180, 0, 256])
            return cv2.normalize(hist, hist).flatten()

        similarity = float(np.clip((cv2.compareHist(vector(golden), vector(sample), cv2.HISTCMP_CORREL) + 1) / 2, 0, 1))
    note = 'Handle ki silai theek hai; kinare par double stitch ek baar check kar lijiye.'
    if settings.GEMINI_API_KEY and not settings.MOCK_MODE:
        try:
            from google import genai
            from google.genai import types
            import io
            buf = io.BytesIO()
            golden.save(buf, format='PNG')
            result = genai.Client(api_key=settings.GEMINI_API_KEY).models.generate_content(
                model=settings.GEMINI_FLASH_MODEL,
                contents=[
                    types.Part.from_bytes(data=buf.getvalue(), mime_type='image/png'),
                    f'Compare normalized product samples. Similarity {similarity:.3f}. Give respectful actionable Hindi/Hinglish defect note in 1-2 sentences.',
                ],
            )
            note = result.text or note
        except Exception:
            pass
    return {'similarity': similarity, 'feedback': note}

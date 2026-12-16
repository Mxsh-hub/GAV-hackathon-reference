import io
import os
import time
import uuid

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageOps

from backend.config import settings


_INR_NOTE_REFERENCE_BGR = {
    '10': (75, 110, 165),
    '20': (85, 180, 175),
    '50': (195, 145, 55),
    '100': (205, 185, 185),
    '200': (55, 190, 235),
    '500': (150, 150, 150),
    '2000': (165, 90, 180),
}

_INR_NOTE_HSV_RANGES = {
    '10': (3, 25, 70, 255, 55, 190),
    '20': (25, 68, 35, 255, 75, 245),
    '50': (78, 118, 65, 255, 50, 250),
    '100': (92, 140, 12, 110, 65, 250),
    '200': (16, 40, 90, 255, 115, 255),
    '2000': (140, 179, 45, 255, 50, 250),
}


def _url(path: str) -> str:
    relative_path = os.path.relpath(path, settings.UPLOAD_DIR).replace('\\', '/')
    return f"{settings.public_base_url}/uploads/{relative_path.lstrip('/')}"


def _save(img: Image.Image, subdir: str, name: str) -> str:
    root = os.path.join(settings.UPLOAD_DIR, subdir)
    os.makedirs(root, exist_ok=True)
    path = os.path.join(root, name)
    img.save(path, format='PNG')
    return _url(path)


def _read(image_bytes: bytes) -> np.ndarray:
    with Image.open(io.BytesIO(image_bytes)) as source:
        if source.width * source.height > 20_000_000:
            raise ValueError('Image exceeds the 20-megapixel processing limit')
        image = ImageOps.exif_transpose(source)
        return cv2.cvtColor(np.asarray(image.convert('RGB')), cv2.COLOR_RGB2BGR)


def _letterbox(bgr: np.ndarray, size: int = 518, pad_value: int = 128) -> np.ndarray:
    height, width = bgr.shape[:2]
    scale = min(size / width, size / height)
    resized = cv2.resize(
        bgr,
        (max(1, round(width * scale)), max(1, round(height * scale))),
        interpolation=cv2.INTER_AREA if scale < 1 else cv2.INTER_CUBIC,
    )
    canvas = np.full((size, size, 3), pad_value, dtype=np.uint8)
    y = (size - resized.shape[0]) // 2
    x = (size - resized.shape[1]) // 2
    canvas[y:y + resized.shape[0], x:x + resized.shape[1]] = resized
    return canvas


def _apply_gray_world_white_balance(bgr: np.ndarray) -> tuple[np.ndarray, float]:
    """Neutralize warm indoor tungsten/CFL casts via gentle Gray-World adaptation."""
    floated = bgr.astype(np.float32)
    means = floated.mean(axis=(0, 1))
    gray_mean = float(means.mean())
    if gray_mean <= 1.0:
        return bgr.copy(), 0.0
    gains = np.clip(gray_mean / np.maximum(means, 1.0), 0.78, 1.28)
    balanced = np.clip(floated * gains[None, None, :], 0, 255).astype(np.uint8)
    # Estimate approximate Kelvin shift from B/R channel gain adjustment
    kelvin_shift = round((float(gains[0]) - float(gains[2])) * 2600.0)
    return balanced, float(kelvin_shift)


def _normalize_color(
    bgr: np.ndarray,
    apply_white_balance: bool = False,
    clahe_clip: float = 2.0,
) -> tuple[np.ndarray, float]:
    working = bgr
    kelvin_shift = 0.0
    if apply_white_balance:
        working, kelvin_shift = _apply_gray_world_white_balance(working)
    lab = cv2.cvtColor(working, cv2.COLOR_BGR2LAB)
    clip = float(np.clip(clahe_clip, 1.0, 5.0))
    lab[:, :, 0] = cv2.createCLAHE(
        clipLimit=clip, tileGridSize=(8, 8)
    ).apply(lab[:, :, 0])
    enhanced = cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)
    return _letterbox(enhanced), kelvin_shift


def _isolate_foreground(bgr: np.ndarray, apply_white_balance: bool = False, clahe_clip: float = 2.0) -> tuple[np.ndarray, float, float]:
    """Isolate foreground craft subject onto a uniform studio backdrop using GrabCut + border priors."""
    enhanced_letterbox, kelvin_shift = _normalize_color(
        bgr, apply_white_balance=apply_white_balance, clahe_clip=clahe_clip
    )
    h, w = enhanced_letterbox.shape[:2]
    mask = np.full((h, w), cv2.GC_PR_BGD, dtype=np.uint8)

    # Outer 4% frame is definite background; central 74% is probable foreground
    border_y = max(2, round(h * 0.04))
    border_x = max(2, round(w * 0.04))
    mask[:border_y, :] = cv2.GC_BGD
    mask[h - border_y:, :] = cv2.GC_BGD
    mask[:, :border_x] = cv2.GC_BGD
    mask[:, w - border_x:] = cv2.GC_BGD

    roi_y = max(border_y + 2, round(h * 0.13))
    roi_x = max(border_x + 2, round(w * 0.13))
    mask[roi_y:h - roi_y, roi_x:w - roi_x] = cv2.GC_PR_FGD

    # Boost edges/high-saturation central pixels as likely foreground
    hsv = cv2.cvtColor(enhanced_letterbox, cv2.COLOR_BGR2HSV)
    edges = cv2.Canny(cv2.cvtColor(enhanced_letterbox, cv2.COLOR_BGR2GRAY), 40, 130)
    salient = (hsv[:, :, 1] > 42) | (edges > 0)
    salient[:border_y, :] = False
    salient[h - border_y:, :] = False
    salient[:, :border_x] = False
    salient[:, w - border_x:] = False
    mask[salient] = cv2.GC_PR_FGD

    bg_model = np.zeros((1, 65), np.float64)
    fg_model = np.zeros((1, 65), np.float64)
    try:
        cv2.grabCut(enhanced_letterbox, mask, None, bg_model, fg_model, 4, cv2.GC_INIT_WITH_MASK)
    except cv2.error:
        rect = (border_x, border_y, w - border_x * 2, h - border_y * 2)
        cv2.grabCut(enhanced_letterbox, mask, rect, bg_model, fg_model, 3, cv2.GC_INIT_WITH_RECT)

    fg_binary = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
    # Clean small speckles while preserving craft silhouette
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    fg_binary = cv2.morphologyEx(fg_binary, cv2.MORPH_CLOSE, kernel)
    fg_binary = cv2.morphologyEx(fg_binary, cv2.MORPH_OPEN, kernel)
    coverage_pct = round(float(np.count_nonzero(fg_binary)) * 100.0 / float(h * w), 1)

    alpha = cv2.GaussianBlur(fg_binary.astype(np.float32) / 255.0, (5, 5), 0)[..., None]
    studio_bg = np.full_like(enhanced_letterbox, 240, dtype=np.float32)
    composited = np.clip(enhanced_letterbox.astype(np.float32) * alpha + studio_bg * (1.0 - alpha), 0, 255).astype(np.uint8)
    return composited, kelvin_shift, coverage_pct


def _detect_note_anchor(bgr: np.ndarray) -> str:
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    edges = cv2.Canny(cv2.GaussianBlur(gray, (5, 5), 0), 50, 150)
    contours, _ = cv2.findContours(edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    img_area = float(bgr.shape[0] * bgr.shape[1])
    for contour in contours:
        area = cv2.contourArea(contour)
        if area < img_area * 0.015 or area > img_area * 0.45:
            continue
        peri = cv2.arcLength(contour, True)
        approx = cv2.approxPolyDP(contour, 0.03 * peri, True)
        if len(approx) == 4:
            _, _, w, h = cv2.boundingRect(approx)
            ratio = max(w, h) / max(1, min(w, h))
            if 1.65 <= ratio <= 2.45:
                return 'INR Currency Anchor Detected'
    return '518px Standard Reference Grid'


def _ordered_box(box: np.ndarray) -> np.ndarray:
    points = np.asarray(box, dtype=np.float32)
    sums = points.sum(axis=1)
    differences = points[:, 1] - points[:, 0]
    return np.array(
        [
            points[np.argmin(sums)],
            points[np.argmin(differences)],
            points[np.argmax(sums)],
            points[np.argmax(differences)],
        ],
        dtype=np.float32,
    )


def _rectify_note_candidate(bgr: np.ndarray, rect: tuple) -> tuple[np.ndarray, float] | None:
    (_, _), (width, height), _ = rect
    short_side = min(width, height)
    long_side = max(width, height)
    if short_side < 18:
        return None
    ratio = long_side / short_side
    if not 1.7 <= ratio <= 2.8:
        return None

    corners = _ordered_box(cv2.boxPoints(rect))
    target = np.array([[0, 0], [239, 0], [239, 99], [0, 99]], dtype=np.float32)
    note = cv2.warpPerspective(
        bgr,
        cv2.getPerspectiveTransform(corners, target),
        (240, 100),
        flags=cv2.INTER_CUBIC,
    )
    return note[8:92, 12:228], ratio


def _note_palette_match(
    note_bgr: np.ndarray,
    denomination_override: str | None = None,
) -> tuple[str, float, np.ndarray] | None:
    hsv = cv2.cvtColor(note_bgr, cv2.COLOR_BGR2HSV)
    candidates: list[tuple[str, np.ndarray, float]] = []
    for denomination, (hue_min, hue_max, sat_min, sat_max, value_min, value_max) in _INR_NOTE_HSV_RANGES.items():
        selected = (
            (hsv[:, :, 0] >= hue_min)
            & (hsv[:, :, 0] <= hue_max)
            & (hsv[:, :, 1] >= sat_min)
            & (hsv[:, :, 1] <= sat_max)
            & (hsv[:, :, 2] >= value_min)
            & (hsv[:, :, 2] <= value_max)
        )
        support = float(np.count_nonzero(selected)) / float(selected.size)
        candidates.append((denomination, selected, support))

    gray_selected = (
        (hsv[:, :, 1] <= 38)
        & (hsv[:, :, 2] >= 65)
        & (hsv[:, :, 2] <= 245)
    )
    candidates.append((
        '500',
        gray_selected,
        float(np.count_nonzero(gray_selected)) / float(gray_selected.size),
    ))
    if denomination_override == '500':
        selected = (
            (hsv[:, :, 1] <= 50)
            & (hsv[:, :, 2] >= 45)
            & (hsv[:, :, 2] <= 250)
        )
        denomination = denomination_override
        support = float(np.count_nonzero(selected)) / float(selected.size)
    elif denomination_override:
        selected = (
            (hsv[:, :, 1] >= 12)
            & (hsv[:, :, 2] >= 45)
            & (hsv[:, :, 2] <= 250)
        )
        denomination = denomination_override
        support = float(np.count_nonzero(selected)) / float(selected.size)
    else:
        gray_candidate = next(candidate for candidate in candidates if candidate[0] == '500')
        color_candidate = max(
            (candidate for candidate in candidates if candidate[0] != '500'),
            key=lambda candidate: candidate[2],
        )
        if gray_candidate[2] >= 0.6 and color_candidate[2] < 0.5:
            denomination, selected, support = gray_candidate
        else:
            denomination, selected, support = color_candidate
    minimum_support = 0.025 if denomination == '500' else 0.035
    if (
        (not denomination_override and support < minimum_support)
        or np.count_nonzero(selected) < 100
    ):
        return None
    if denomination == '500':
        reference_pixels = (
            (hsv[:, :, 1] <= 65)
            & (hsv[:, :, 2] >= 100)
            & (hsv[:, :, 2] <= 250)
        )
    else:
        reference_pixels = (
            (hsv[:, :, 1] >= 8)
            & (hsv[:, :, 2] >= 105)
            & (hsv[:, :, 2] <= 250)
        )
    if np.count_nonzero(reference_pixels) < 100:
        reference_pixels = selected
    observed_bgr = np.median(note_bgr[reference_pixels], axis=0).astype(np.uint8)
    confidence = min(1.0, support / 0.18)
    return denomination, confidence, observed_bgr


def _detect_inr_note_reference(
    bgr: np.ndarray,
    denomination_override: str | None = None,
) -> dict:
    height, width = bgr.shape[:2]
    image_area = float(height * width)
    candidates: list[tuple[tuple, float]] = []

    def add_candidate(rect: tuple, contour_area: float = 0.0) -> None:
        (_, _), (rect_width, rect_height), _ = rect
        rect_area = float(rect_width * rect_height)
        if rect_area <= 0 or not 0.00035 <= rect_area / image_area <= 0.12:
            return
        if min(rect_width, rect_height) < max(22, height * 0.025):
            return
        if max(rect_width, rect_height) < max(70, width * 0.06):
            return
        if contour_area and contour_area / rect_area < 0.12:
            return
        candidates.append((rect, contour_area / rect_area if contour_area else 0.35))

    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    edges = cv2.Canny(cv2.GaussianBlur(gray, (5, 5), 0), 25, 90)
    contours, _ = cv2.findContours(edges, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
    for contour in contours:
        area = cv2.contourArea(contour)
        if area < image_area * 0.0002 or area > image_area * 0.12:
            continue
        add_candidate(cv2.minAreaRect(contour), area)

    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
    for lower_hue, upper_hue in ((0, 35), (30, 75), (80, 125), (115, 155), (145, 179)):
        mask = cv2.inRange(
            hsv,
            np.array([lower_hue, 20, 45], dtype=np.uint8),
            np.array([upper_hue, 255, 255], dtype=np.uint8),
        )
        mask = cv2.morphologyEx(
            mask,
            cv2.MORPH_CLOSE,
            cv2.getStructuringElement(cv2.MORPH_RECT, (5, 3)),
        )
        color_contours, _ = cv2.findContours(
            mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE
        )
        for contour in color_contours:
            if cv2.contourArea(contour) < image_area * 0.00025:
                continue
            add_candidate(cv2.minAreaRect(contour), cv2.contourArea(contour))

    unique_candidates: list[tuple[tuple, float]] = []
    for rect, fill in sorted(candidates, key=lambda candidate: candidate[1], reverse=True):
        center = rect[0]
        if any(
            abs(center[0] - existing[0][0][0]) < 8
            and abs(center[1] - existing[0][0][1]) < 8
            for existing in unique_candidates
        ):
            continue
        unique_candidates.append((rect, fill))
        if len(unique_candidates) >= 500:
            break

    best = None
    for rect, fill in unique_candidates:
        rectified = _rectify_note_candidate(bgr, rect)
        if rectified is None:
            continue
        note, ratio = rectified
        palette = _note_palette_match(note, denomination_override)
        if palette is None:
            continue
        denomination, confidence, observed_bgr = palette
        shape_score = max(0.0, 1.0 - abs(ratio - 2.15) / 1.3)
        texture_score = min(1.0, float(np.std(cv2.cvtColor(note, cv2.COLOR_BGR2GRAY))) / 55.0)
        score = 0.60 * confidence + 0.22 * shape_score + 0.12 * texture_score + 0.06 * min(1.0, fill)
        if best is None or score > best['score']:
            best = {
                'denomination': denomination,
                'confidence': round(confidence, 3),
                'observed_bgr': observed_bgr,
                'score': score,
                'rect': rect,
            }

    if best is None or (not denomination_override and best['confidence'] < 0.35):
        raise ValueError(
            'No Indian banknote color reference was detected. Include a full, clearly visible INR note beside the product.'
        )
    center, (rect_width, rect_height), angle = best['rect']
    corners = cv2.boxPoints((center, (rect_width, rect_height), angle))
    left = max(0.0, float(np.min(corners[:, 0])))
    top = max(0.0, float(np.min(corners[:, 1])))
    right = min(float(width), float(np.max(corners[:, 0])))
    bottom = min(float(height), float(np.max(corners[:, 1])))
    best['reference_box'] = {
        'left': round(left * 100 / width, 2),
        'top': round(top * 100 / height, 2),
        'width': round((right - left) * 100 / width, 2),
        'height': round((bottom - top) * 100 / height, 2),
    }
    return best


def _apply_inr_note_reference(
    bgr: np.ndarray,
    reference_box: tuple[float, float, float, float] | None = None,
    denomination_override: str | None = None,
) -> tuple[np.ndarray, dict]:
    if reference_box:
        left, top, box_width, box_height = reference_box
        image_height, image_width = bgr.shape[:2]
        x0 = round(image_width * left / 100)
        y0 = round(image_height * top / 100)
        x1 = round(image_width * (left + box_width) / 100)
        y1 = round(image_height * (top + box_height) / 100)
        note_search_area = bgr[max(0, y0):min(image_height, y1), max(0, x0):min(image_width, x1)]
        if note_search_area.size == 0:
            raise ValueError('The banknote reference guide does not overlap the uploaded image')
        palette = _note_palette_match(note_search_area, denomination_override)
        if palette is None:
            raise ValueError(
                'The selected banknote color was not found inside the reference guide. Reposition the note or choose Auto-detect.'
            )
        denomination, confidence, observed_bgr = palette
        reference = {
            'denomination': denomination,
            'confidence': confidence,
            'observed_bgr': observed_bgr,
            'reference_box': {
                'left': left,
                'top': top,
                'width': box_width,
                'height': box_height,
            },
        }
    else:
        reference = _detect_inr_note_reference(
            bgr,
            denomination_override=denomination_override,
        )
    denomination = reference['denomination']
    observed = np.maximum(reference['observed_bgr'].astype(np.float32), 1.0)
    target = np.asarray(_INR_NOTE_REFERENCE_BGR[denomination], dtype=np.float32)
    gains = np.clip(target / observed, 0.72, 1.38)
    gains = 1.0 + (gains - 1.0) * 0.75
    result = np.clip(bgr.astype(np.float32) * gains[None, None, :], 0, 255).astype(np.uint8)
    return result, {
        'denomination': denomination,
        'confidence': reference['confidence'],
        'color_reference': 'inr_banknote',
        'reference_box': reference['reference_box'],
    }


def normalize_product_photo(
    image_bytes: bytes,
    mode: str = 'opencv',
    subdir: str = 'qa',
    apply_white_balance: bool = False,
    clahe_clip: float = 2.0,
    color_reference: str | None = None,
    reference_box: tuple[float, float, float, float] | None = None,
    reference_denomination: str | None = None,
) -> dict:
    if mode not in {'raw', 'opencv', 'isolate'}:
        raise ValueError('mode must be raw, opencv, or isolate')
    if color_reference not in {None, 'inr_banknote'}:
        raise ValueError('color_reference must be None or inr_banknote')
    if reference_denomination not in {None, '10', '20', '50', '100', '200', '500', '2000'}:
        raise ValueError('reference_denomination must be a supported INR banknote value')

    started = time.perf_counter()
    source = _read(image_bytes)
    raw = Image.fromarray(cv2.cvtColor(source, cv2.COLOR_BGR2RGB))
    working = source
    note_reference = None
    if mode != 'raw' and apply_white_balance and color_reference == 'inr_banknote':
        working, note_reference = _apply_inr_note_reference(
            source,
            reference_box,
            reference_denomination,
        )
    clahe_applied = mode != 'raw'
    white_balance_applied = bool(
        apply_white_balance and mode != 'raw' and (color_reference != 'inr_banknote' or note_reference)
    )
    kelvin_shift = 0.0
    foreground_pct = 100.0
    isolation_applied = False

    if mode == 'raw':
        output = _letterbox(source)
    elif mode == 'opencv':
        output, kelvin_shift = _normalize_color(
            working,
            apply_white_balance=white_balance_applied and color_reference != 'inr_banknote',
            clahe_clip=clahe_clip,
        )
    else:
        output, kelvin_shift, foreground_pct = _isolate_foreground(
            working,
            apply_white_balance=white_balance_applied and color_reference != 'inr_banknote',
            clahe_clip=clahe_clip,
        )
        isolation_applied = True

    src_gray = cv2.cvtColor(_letterbox(source), cv2.COLOR_BGR2GRAY)
    out_gray = cv2.cvtColor(output, cv2.COLOR_BGR2GRAY)
    src_std = float(np.std(src_gray))
    out_std = float(np.std(out_gray))
    contrast_gain_pct = round(((out_std - src_std) / max(1.0, src_std)) * 100.0, 1)

    normalized = Image.fromarray(cv2.cvtColor(output, cv2.COLOR_BGR2RGB))
    name = f'{uuid.uuid4().hex}.png'
    elapsed_ms = round((time.perf_counter() - started) * 1000.0, 1)
    return {
        'raw_url': _save(raw, subdir, f'raw_{name}'),
        'normalized_url': _save(normalized, subdir, name),
        'image': normalized,
        'white_balance_applied': white_balance_applied,
        'clahe_applied': clahe_applied,
        'isolation_applied': isolation_applied,
        'width': source.shape[1],
        'height': source.shape[0],
        'clahe_clip_limit': round(float(np.clip(clahe_clip, 1.0, 5.0)), 1) if clahe_applied else 0.0,
        'color_temp_shift_k': kelvin_shift,
        'contrast_gain_pct': contrast_gain_pct,
        'foreground_pct': foreground_pct,
        'scale_calibration': (
            f"INR ₹{note_reference['denomination']} color reference"
            if note_reference
            else _detect_note_anchor(source)
        ),
        'color_reference': note_reference['color_reference'] if note_reference else None,
        'reference_denomination': note_reference['denomination'] if note_reference else None,
        'calibration_confidence': note_reference['confidence'] if note_reference else None,
        'reference_box': note_reference['reference_box'] if note_reference else None,
        'processing_ms': elapsed_ms,
    }


def render_qa_comparison_image(golden: Image.Image, sample: Image.Image, similarity: float) -> str:
    status = 'PASS' if similarity >= .90 else ('REWORK_RECOMMENDED' if similarity >= .78 else 'FAIL_REWORK')
    canvas = Image.new('RGB', (1056, 570), 'white')
    draw = ImageDraw.Draw(canvas)
    draw.rectangle((0, 0, 1056, 34), fill=(35, 70, 60))
    draw.text((12, 10), f'Similarity {similarity:.2f} | {status}', fill='white')
    for x, image, label in [
        (0, golden, 'Golden Sample [Normalized]'),
        (538, sample, 'Member Day-2 Sample [Normalized]'),
    ]:
        canvas.paste(image.convert('RGB').resize((518, 518)), (x + 10, 42))
        draw.text((x + 10, 548), label, fill='black')
        for grid_x in range(x + 10, x + 529, 74):
            draw.line((grid_x, 42, grid_x, 560), fill=(190, 190, 190), width=1)
    filename = f'{uuid.uuid4().hex}.png'
    return _save(canvas, 'qa', filename)


def normalize_receipt_photo(image_bytes: bytes) -> dict:
    bgr = _read(image_bytes)
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    coords = np.column_stack(np.where(gray < 245))
    angle = 0.0
    if len(coords) > 10:
        angle = cv2.minAreaRect(coords.astype(np.float32))[-1]
        angle = -(90 + angle) if angle < -45 else -angle
        height, width = bgr.shape[:2]
        matrix = cv2.getRotationMatrix2D((width // 2, height // 2), angle, 1)
        bgr = cv2.warpAffine(
            bgr, matrix, (width, height), borderMode=cv2.BORDER_REPLICATE
        )
    denoised = cv2.bilateralFilter(bgr, 9, 75, 75)
    scan = cv2.adaptiveThreshold(
        cv2.cvtColor(denoised, cv2.COLOR_BGR2GRAY),
        255,
        cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv2.THRESH_BINARY,
        31,
        11,
    )
    stem = uuid.uuid4().hex
    return {
        'raw_url': _save(
            Image.fromarray(cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)),
            'receipts',
            f'{stem}_leveled.png',
        ),
        'normalized_url': _save(Image.fromarray(scan), 'receipts', f'{stem}_scan.png'),
        'deskew_angle': angle,
    }

import io
import os
import time
import uuid

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageOps

from backend.config import settings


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


def normalize_product_photo(
    image_bytes: bytes,
    mode: str = 'opencv',
    subdir: str = 'qa',
    apply_white_balance: bool = False,
    clahe_clip: float = 2.0,
) -> dict:
    if mode not in {'raw', 'opencv', 'isolate'}:
        raise ValueError('mode must be raw, opencv, or isolate')

    started = time.perf_counter()
    source = _read(image_bytes)
    raw = Image.fromarray(cv2.cvtColor(source, cv2.COLOR_BGR2RGB))
    clahe_applied = mode != 'raw'
    white_balance_applied = bool(apply_white_balance and mode != 'raw')
    kelvin_shift = 0.0
    foreground_pct = 100.0
    isolation_applied = False

    if mode == 'raw':
        output = _letterbox(source)
    elif mode == 'opencv':
        output, kelvin_shift = _normalize_color(
            source,
            apply_white_balance=white_balance_applied,
            clahe_clip=clahe_clip,
        )
    else:
        output, kelvin_shift, foreground_pct = _isolate_foreground(
            source,
            apply_white_balance=white_balance_applied,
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
        'scale_calibration': _detect_note_anchor(source),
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

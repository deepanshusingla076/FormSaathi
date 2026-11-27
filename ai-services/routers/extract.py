"""
FormSaathi AI Services — PDF Extraction Router

Page-level text extraction from PDF documents. Uses PyMuPDF for
selectable-text pages and Tesseract OCR (Hindi + English) for
scanned pages. Each page carries its extraction method and a
confidence value when OCR was used.
"""
import os
import re
from io import BytesIO

import numpy as np
try:
    import cv2
except ImportError:
    cv2 = None

try:
    import pymupdf as fitz
except ImportError:
    import fitz
import pytesseract
from fastapi import APIRouter, File, HTTPException, UploadFile
from PIL import Image

router = APIRouter(prefix="/extract", tags=["extraction"])

OCR_MIN_CHARACTERS = 24
OCR_DPI = 200

_configured_tesseract = os.getenv("TESSERACT_CMD")
_default_tesseract = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
if _configured_tesseract:
    pytesseract.pytesseract.tesseract_cmd = _configured_tesseract
elif os.path.exists(_default_tesseract):
    pytesseract.pytesseract.tesseract_cmd = _default_tesseract


def _hindi_lang_available() -> bool:
    try:
        langs = pytesseract.get_languages()
        return "hin" in langs
    except Exception:
        return False


def _preprocess_image_for_ocr(image: Image.Image) -> tuple[Image.Image, bool]:
    """
    Apply OpenCV preprocessing to improve OCR accuracy on scanned or photographed
    documents: grayscale conversion, upscaling small images, mild denoising,
    subtle deskewing, and adaptive thresholding on low-contrast scans.
    """
    if image.mode not in ("RGB", "L"):
        image = image.convert("RGB")
    if cv2 is None:
        return image, False

    arr = np.array(image)
    gray = cv2.cvtColor(arr, cv2.COLOR_RGB2GRAY) if arr.ndim == 3 else arr

    # Upscale small images so Tesseract has sufficient character height
    h, w = gray.shape[:2]
    if w < 1200 and w > 0:
        scale = min(2.5, 1400.0 / w)
        gray = cv2.resize(
            gray, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_CUBIC
        )

    # Mild denoising without blurring text edges
    denoised = cv2.fastNlMeansDenoising(gray, None, h=8, templateWindowSize=7, searchWindowSize=21)

    # Subtle deskew if text block is tilted between 0.5 and 15 degrees
    try:
        thresh_inv = cv2.threshold(denoised, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)[1]
        coords = np.column_stack(np.where(thresh_inv > 0))
        if len(coords) > 100:
            angle = cv2.minAreaRect(coords)[-1]
            if angle < -45:
                angle = -(90 + angle)
            else:
                angle = -angle
            if 0.5 < abs(angle) < 15.0:
                (ch, cw) = denoised.shape[:2]
                center = (cw // 2, ch // 2)
                matrix = cv2.getRotationMatrix2D(center, angle, 1.0)
                denoised = cv2.warpAffine(
                    denoised, matrix, (cw, ch),
                    flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE
                )
    except Exception:
        pass

    # If image has uneven lighting / low contrast, apply adaptive thresholding
    stddev = float(np.std(denoised))
    if stddev < 55.0:
        processed = cv2.adaptiveThreshold(
            denoised, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 31, 11
        )
    else:
        processed = denoised

    return Image.fromarray(processed), True


def _ocr_image(image: Image.Image) -> tuple[str, float | None]:
    """Run OCR on a PIL Image with OpenCV preprocessing. Supports Hindi + English."""
    processed_image, _ = _preprocess_image_for_ocr(image)
    lang = "hin+eng" if _hindi_lang_available() else "eng"
    data = pytesseract.image_to_data(
        processed_image, lang=lang, output_type=pytesseract.Output.DICT, config="--psm 6"
    )
    words, confidences = [], []
    for text, confidence in zip(data["text"], data["conf"]):
        cleaned = text.strip()
        if not cleaned:
            continue
        words.append(cleaned)
        try:
            value = float(confidence)
            if value >= 0:
                confidences.append(value)
        except (TypeError, ValueError):
            pass
    avg_confidence = (
        round(sum(confidences) / len(confidences) / 100, 3) if confidences else None
    )
    return " ".join(words), avg_confidence


def _ocr_page(page: fitz.Page) -> tuple[str, float | None]:
    """Run OCR on a single page image. Supports Hindi + English."""
    pixmap = page.get_pixmap(dpi=OCR_DPI, alpha=False)
    image = Image.open(BytesIO(pixmap.tobytes("png")))
    return _ocr_image(image)


def _extract_basic_fields(text: str) -> dict:
    """Conservative regex extraction of common field types."""
    return {
        "emails": sorted(set(
            re.findall(r"\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b", text, re.I)
        )),
        "phoneNumbers": sorted(set(
            re.findall(r"(?<!\d)(?:\+?91[\s-]?)?[6-9]\d{9}(?!\d)", text)
        )),
        "dates": sorted(set(re.findall(
            r"\b(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{1,2}\s+"
            r"(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)"
            r"[a-z]*\s+\d{2,4})\b",
            text, re.I,
        ))),
        "incomeFigures": sorted(set(re.findall(
            r"(?:Rs\.?|INR|₹)\s*[\d,]+(?:\.\d+)?(?:\s*(?:lakh|lakhs|crore))?",
            text, re.I,
        ))),
        "percentages": sorted(set(re.findall(
            r"\b\d{1,3}(?:\.\d+)?(?:\s*%|\s*percent(?:age)?)", text, re.I
        ))),
        "aadhaarNumbers": sorted(set(re.findall(
            r"\b\d{4}\s?\d{4}\s?\d{4}\b", text
        ))),
    }


SUPPORTED_IMAGE_EXTENSIONS = (".jpg", ".jpeg", ".png")


@router.post("/text")
async def extract_text(file: UploadFile = File(...)) -> dict:
    """
    Extract text from a PDF or image file (JPG, JPEG, PNG), with OCR fallback
    for scanned PDF pages and direct OCR for images. Supports Hindi and English text.
    """
    filename = file.filename or ""
    lower_name = filename.lower()
    is_pdf = lower_name.endswith(".pdf")
    is_image = lower_name.endswith(SUPPORTED_IMAGE_EXTENSIONS)

    if not is_pdf and not is_image:
        raise HTTPException(
            status_code=400,
            detail="Only PDF, JPG, JPEG, and PNG files are supported.",
        )

    contents = await file.read()

    if is_image:
        try:
            image = Image.open(BytesIO(contents))
            image.verify()
            image = Image.open(BytesIO(contents))
        except Exception as error:
            raise HTTPException(
                status_code=400, detail="The file is not a readable image."
            ) from error

        try:
            text, confidence = _ocr_image(image)
            extraction_method = "OCR"
        except pytesseract.TesseractNotFoundError:
            text = "[Image document — OCR unavailable: Tesseract OCR is not installed]"
            extraction_method = "OCR"
            confidence = None

        pages = [{
            "page": 1,
            "text": text,
            "extractionMethod": extraction_method,
            "confidence": confidence,
        }]
        return {
            "filename": filename,
            "pageCount": 1,
            "pages": pages,
            "fields": _extract_basic_fields(text),
        }

    try:
        document = fitz.open(stream=contents, filetype="pdf")
    except Exception as error:
        raise HTTPException(
            status_code=400, detail="The file is not a readable PDF."
        ) from error

    pages = []
    combined_text = []
    try:
        for page_number, page in enumerate(document, start=1):
            text = page.get_text("text").strip()
            extraction_method = "TEXT"
            confidence = None
            if len(re.sub(r"\s+", "", text)) < OCR_MIN_CHARACTERS:
                try:
                    text, confidence = _ocr_page(page)
                    extraction_method = "OCR"
                except pytesseract.TesseractNotFoundError:
                    if not text:
                        text = "[Scanned or image page — OCR unavailable: Tesseract OCR is not installed]"
                    extraction_method = "TEXT"
                    confidence = None
            combined_text.append(text)
            pages.append({
                "page": page_number,
                "text": text,
                "extractionMethod": extraction_method,
                "confidence": confidence,
            })
    finally:
        document.close()

    full_text = "\n".join(combined_text)
    return {
        "filename": filename,
        "pageCount": len(pages),
        "pages": pages,
        "fields": _extract_basic_fields(full_text),
    }


# Backward-compatible endpoint (old path used by existing backend)
@router.post("")
async def extract_text_compat(file: UploadFile = File(...)) -> dict:
    """Legacy endpoint — redirects to /extract/text."""
    return await extract_text(file)

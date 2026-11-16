"""
FormSaathi AI Services — PDF Extraction Router
Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
All rights reserved.

Page-level text extraction from PDF documents. Uses PyMuPDF for
selectable-text pages and Tesseract OCR (Hindi + English) for
scanned pages. Each page carries its extraction method and a
confidence value when OCR was used.
"""
import os
import re
from io import BytesIO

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


def _ocr_page(page: fitz.Page) -> tuple[str, float | None]:
    """Run OCR on a single page image. Supports Hindi + English."""
    pixmap = page.get_pixmap(dpi=OCR_DPI, alpha=False)
    image = Image.open(BytesIO(pixmap.tobytes("png")))
    lang = "hin+eng" if _hindi_lang_available() else "eng"
    data = pytesseract.image_to_data(
        image, lang=lang, output_type=pytesseract.Output.DICT, config="--psm 6"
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


@router.post("/text")
async def extract_text(file: UploadFile = File(...)) -> dict:
    """
    Extract text from a PDF file page by page, with OCR fallback
    for scanned pages. Supports Hindi and English text.
    """
    filename = file.filename or ""
    if not filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    contents = await file.read()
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
                except pytesseract.TesseractNotFoundError as error:
                    raise HTTPException(
                        status_code=503,
                        detail=(
                            "OCR is required for this scanned PDF but "
                            "Tesseract is not installed."
                        ),
                    ) from error
                extraction_method = "OCR"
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

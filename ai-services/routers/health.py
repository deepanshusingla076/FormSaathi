"""
FormSaathi AI Services — Health Router
Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
All rights reserved.

Service health and readiness checks.
"""
import os

from fastapi import APIRouter
import pytesseract

router = APIRouter(tags=["health"])

_configured_tesseract = os.getenv("TESSERACT_CMD")
_default_tesseract = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
if _configured_tesseract:
    pytesseract.pytesseract.tesseract_cmd = _configured_tesseract
elif os.path.exists(_default_tesseract):
    pytesseract.pytesseract.tesseract_cmd = _default_tesseract


def _ocr_available() -> bool:
    try:
        pytesseract.get_tesseract_version()
        return True
    except Exception:
        return False


def _spacy_available() -> bool:
    try:
        import spacy  # noqa: F811
        spacy.load("en_core_web_sm")
        return True
    except (ImportError, OSError, Exception):
        return False


@router.get("/health")
def health():
    return {
        "service": "formsaathi-ai-services",
        "version": "2.0.0",
        "status": "running",
        "ocr": "available" if _ocr_available() else "unavailable",
        "nlp": "available" if _spacy_available() else "unavailable",
    }

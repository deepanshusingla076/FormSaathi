"""
FormSaathi AI Services — Health Router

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


def _hindi_ocr_available() -> bool:
    try:
        return "hin" in pytesseract.get_languages()
    except Exception:
        return False


def _opencv_available() -> bool:
    try:
        import cv2  # noqa: F401
        return True
    except Exception:
        return False


@router.get("/health")
def health():
    return {
        "service": "formsaathi-ai-services",
        "version": "2.0.0",
        "status": "running",
        "ocr": "available" if _ocr_available() else "unavailable",
        "hindi_ocr": "available" if _hindi_ocr_available() else "unavailable",
        "opencv": "available" if _opencv_available() else "unavailable",
        "nlp": "available",
        "llm": "configured" if os.getenv("GEMINI_API_KEY") else "extractive_fallback",
    }

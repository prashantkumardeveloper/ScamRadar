"""Screenshot OCR extraction service using Tesseract with graceful unavailability handling."""

from __future__ import annotations

import io
import shutil
from typing import Any

import pytesseract
from PIL import Image, ImageOps


def is_tesseract_available() -> bool:
    return shutil.which("tesseract") is not None


def extract_text_from_screenshot(image_bytes: bytes) -> dict[str, Any]:
    """Extract text from screenshot image bytes if Tesseract binary is available."""
    try:
        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    except Exception as exc:
        return {
            "ocr_available": is_tesseract_available(),
            "extracted_text": "",
            "error": f"Invalid screenshot image: {exc}",
        }

    if not is_tesseract_available():
        return {
            "ocr_available": False,
            "extracted_text": "",
            "error": (
                "Server-side Tesseract OCR binary is not installed on this host. "
                "Client-side OCR or manual text review is required."
            ),
        }

    try:
        gray = ImageOps.grayscale(img)
        text = pytesseract.image_to_string(gray, lang="eng").strip()
        return {
            "ocr_available": True,
            "extracted_text": text,
            "error": None,
        }
    except Exception as exc:
        return {
            "ocr_available": False,
            "extracted_text": "",
            "error": f"OCR extraction failed: {exc}",
        }

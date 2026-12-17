"""Shared text preprocessing utilities for ScamRadar ML training and inference."""

from __future__ import annotations

import re
import unicodedata

URL_RE = re.compile(r"(https?://\S+|www\.\S+)", re.IGNORECASE)
UPI_URI_RE = re.compile(r"upi://pay\S*", re.IGNORECASE)
UPI_ID_RE = re.compile(r"\b[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32}\b")
EMAIL_RE = re.compile(r"\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b")
PHONE_RE = re.compile(r"(?:\+?91[\s-]?)?[6-9]\d{9}\b|\b\d{3,5}[\s-]\d{6,8}\b")
AMOUNT_RE = re.compile(
    r"(?:rs\.?|inr|₹|\$)\s*\d[\d,]*(?:\.\d{1,2})?|\b\d[\d,]*(?:\.\d{1,2})?\s*(?:rs|inr|rupees|lakh|crore)\b",
    re.IGNORECASE,
)
OTP_RE = re.compile(r"\b\d{4,8}\b")
WHITESPACE_RE = re.compile(r"\s+")


def preprocess_text(text: str) -> str:
    """Normalize multilingual (English, Hindi, Hinglish) text while preserving structural tokens."""
    if not text:
        return ""
    normalized = unicodedata.normalize("NFKC", text).strip().lower()
    normalized = UPI_URI_RE.sub(" __upi_uri__ ", normalized)
    normalized = URL_RE.sub(" __url__ ", normalized)
    normalized = EMAIL_RE.sub(" __email__ ", normalized)
    normalized = UPI_ID_RE.sub(" __upi_id__ ", normalized)
    normalized = AMOUNT_RE.sub(" __amount__ ", normalized)
    normalized = PHONE_RE.sub(" __phone__ ", normalized)
    normalized = OTP_RE.sub(" __num__ ", normalized)
    # Remove noisy punctuation while preserving Devanagari (\u0900-\u097F), alphanumeric, underscore, and spaces
    normalized = re.sub(r"[^\w\s\u0900-\u097F]", " ", normalized)
    normalized = WHITESPACE_RE.sub(" ", normalized).strip()
    return normalized

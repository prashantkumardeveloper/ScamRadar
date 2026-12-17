"""Anonymization, duplicate signature grouping, and demo intelligence seeding."""

from __future__ import annotations

import hashlib
import re
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.db.models import ScamTemplate

PII_PHONE_RE = re.compile(r"(?:\+?91[\s-]?)?[6-9]\d{9}\b")
PII_EMAIL_RE = re.compile(r"\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b")
PII_UPI_RE = re.compile(r"\b[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32}\b")
PII_CARD_ACC_RE = re.compile(r"\b\d{10,16}\b")
URL_RE = re.compile(r"(https?://[^\s<>'\"]+)", re.IGNORECASE)


def anonymize_scam_text(raw_text: str) -> str:
    """Scrub personal phone numbers, emails, UPI IDs, and long account/card numbers before storage."""
    text = PII_EMAIL_RE.sub("[REDACTED_EMAIL]", raw_text)
    text = PII_UPI_RE.sub("[REDACTED_UPI_ID]", text)
    text = PII_PHONE_RE.sub("[REDACTED_PHONE]", text)
    text = PII_CARD_ACC_RE.sub("[REDACTED_NUMBER]", text)
    text = URL_RE.sub("[SUSPICIOUS_URL]", text)
    return text.strip()


def compute_template_signature(anonymized_text: str) -> str:
    normalized = re.sub(r"\s+", " ", anonymized_text.lower()).strip()
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()


DEMO_TEMPLATES = [
    {
        "title": "Fake Bank KYC Suspension SMS (English)",
        "anonymized_text": "URGENT: Your SBI YONO account will be blocked today. Complete PAN KYC immediately at [SUSPICIOUS_URL] or call [REDACTED_PHONE].",
        "category": "fake_kyc",
        "language": "en",
        "verdict": "Likely Scam",
        "risk_score": 88,
        "warning_signals": ["Fake KYC / Account Freeze Threat", "Artificial Urgency", "Suspicious TLD"],
        "report_count": 42,
    },
    {
        "title": "UPI Cashback / PIN-to-Receive Trap (Hinglish)",
        "anonymized_text": "Aapko PhonePe par Rs 2,499 ka cashback mila hai! Cashback bank mein lene ke liye request accept karke apna UPI PIN daalein.",
        "category": "upi_collect_scam",
        "language": "hinglish",
        "verdict": "Likely Scam",
        "risk_score": 92,
        "warning_signals": ["UPI PIN / QR Coercion to Receive Money", "Lottery / Prize / Cashback Lure"],
        "report_count": 37,
    },
    {
        "title": "Electricity Disconnection Threat (Hindi)",
        "anonymized_text": "बिजली विभाग सूचना: आपका पिछला बिजली बिल अपडेट नहीं हुआ है। आज रात 9:30 बजे आपकी बिजली काट दी जाएगी। तुरंत [REDACTED_PHONE] पर कॉल करें।",
        "category": "impersonation",
        "language": "hi",
        "verdict": "Likely Scam",
        "risk_score": 84,
        "warning_signals": ["Authority / Utility Impersonation", "Artificial Urgency / Fear Pressure"],
        "report_count": 29,
    },
    {
        "title": "Telegram Task / YouTube Like Job Scam (English)",
        "anonymized_text": "Work from home part-time job! Earn Rs 3,000 to Rs 8,000 daily by liking YouTube videos and completing Telegram tasks. Message HR on WhatsApp [REDACTED_PHONE].",
        "category": "job_scam",
        "language": "en",
        "verdict": "Likely Scam",
        "risk_score": 81,
        "warning_signals": ["Unrealistic Job / Task Bait", "ML Classifier High Similarity"],
        "report_count": 24,
    },
    {
        "title": "Customs / Digital Arrest Impersonation (Hinglish)",
        "anonymized_text": "Aapke naam par ek courier aaya hai jisme drugs mile hain, Mumbai Police se bol raha hun, video call par aaiye warna arrest warrant niklega.",
        "category": "impersonation",
        "language": "hinglish",
        "verdict": "Likely Scam",
        "risk_score": 89,
        "warning_signals": ["Law Enforcement Impersonation", "Fear & Coercion"],
        "report_count": 31,
    },
]


def seed_demo_templates(db: Session) -> None:
    """Seed clearly labelled demo scam intelligence templates if database is empty."""
    existing = db.query(ScamTemplate).count()
    if existing > 0:
        return

    now = datetime.now(timezone.utc)
    for item in DEMO_TEMPLATES:
        sig = compute_template_signature(item["anonymized_text"])
        db.add(
            ScamTemplate(
                signature_hash=sig,
                title=item["title"],
                anonymized_text=item["anonymized_text"],
                category=item["category"],
                language=item["language"],
                verdict=item["verdict"],
                risk_score=item["risk_score"],
                warning_signals=item["warning_signals"],
                report_count=item["report_count"],
                is_demo=True,
                created_at=now,
                last_reported_at=now,
            )
        )
    db.commit()

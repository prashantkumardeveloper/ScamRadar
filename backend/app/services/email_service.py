"""SMTP email notification adapter for Trusted Circle alerts."""

from __future__ import annotations

import logging
import smtplib
from email.message import EmailMessage

from app.core.config import get_settings

logger = logging.getLogger(__name__)


def send_trusted_circle_email(
    recipient_email: str,
    recipient_name: str,
    sender_name: str,
    scan_type: str,
    verdict: str,
    risk_score: int,
    summary: str,
) -> str:
    """Send second-opinion alert via SMTP if configured; otherwise log safely and report status."""
    settings = get_settings()
    if not settings.SMTP_HOST:
        logger.info("SMTP not configured; Trusted Circle alert logged locally for %s.", recipient_email)
        return "logged_smtp_not_configured"

    msg = EmailMessage()
    msg["Subject"] = f"[ScamRadar Second Opinion] {verdict} ({risk_score}/100) shared by {sender_name}"
    msg["From"] = settings.SMTP_FROM_EMAIL
    msg["To"] = recipient_email
    msg.set_content(
        f"Hello {recipient_name},\n\n"
        f"{sender_name} explicitly requested a second opinion on a suspicious {scan_type} via ScamRadar.\n\n"
        f"Verdict: {verdict} (Risk Score: {risk_score}/100)\n\n"
        f"Summary:\n{summary}\n\n"
        f"---\n"
        f"ScamRadar provides automated risk screening only. Please help {sender_name} verify through official channels."
    )

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as server:
            if settings.SMTP_USE_TLS:
                server.starttls()
            if settings.SMTP_USER and settings.SMTP_PASSWORD:
                server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.send_message(msg)
        return "sent"
    except Exception as exc:
        logger.exception("SMTP send failed: %s", exc)
        return "failed"

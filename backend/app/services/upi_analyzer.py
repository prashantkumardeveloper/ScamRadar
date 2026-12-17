"""UPI Payment Request & URI Analyzer with Pay vs Collect education and mismatch detection."""

from __future__ import annotations

import re
from typing import Any
from urllib.parse import parse_qs, urlparse

from app.schemas.analysis import DetectedSignal

UPI_URI_RE = re.compile(r"upi://pay\?[^\s<>'\"]+", re.IGNORECASE)
UPI_ID_RE = re.compile(r"\b([a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32})\b")
AMOUNT_RE = re.compile(r"(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)", re.IGNORECASE)

SUSPICIOUS_PAYEE_KEYWORDS = (
    "lottery",
    "prize",
    "winner",
    "kbc",
    "cashback",
    "refund",
    "reward",
    "kyc",
    "customs",
    "police",
    "cbi",
    "sbi",
    "hdfc",
    "icici",
    "paytm",
    "phonepe",
    "amazon",
    "flipkart",
    "pmkisan",
    "helpdesk",
    "support",
    "vip",
)

PERSONAL_PSP_HANDLES = (
    "okaxis",
    "okicici",
    "oksbi",
    "okhdfcbank",
    "ybl",
    "ibl",
    "axl",
    "paytm",
    "apl",
    "waicici",
)


def analyze_upi_request(
    input_text: str,
    expected_payee_name: str | None = None,
    request_type_hint: str = "unknown",
) -> dict[str, Any]:
    signals: list[DetectedSignal] = []
    limitations: list[str] = [
        "ScamRadar does NOT connect to NPCI or bank PSP APIs and cannot verify the legal owner or KYC status of any UPI ID."
    ]

    uri_match = UPI_URI_RE.search(input_text)
    extracted: dict[str, Any] = {
        "upi_uri_found": bool(uri_match),
        "payee_vpa": None,
        "payee_name": None,
        "amount": None,
        "currency": "INR",
        "transaction_note": None,
        "transaction_ref": None,
        "merchant_code": None,
        "detected_flow": request_type_hint,
        "pay_vs_collect_guide": (
            "PAY means YOU choose to send money. COLLECT means someone sent you a payment request. "
            "Entering your UPI PIN ALWAYS deducts money from your account—you NEVER need a UPI PIN or QR scan to receive money."
        ),
    }

    if uri_match:
        parsed = urlparse(uri_match.group(0))
        params = parse_qs(parsed.query)
        extracted["payee_vpa"] = params.get("pa", [None])[0]
        extracted["payee_name"] = params.get("pn", [None])[0]
        extracted["amount"] = params.get("am", [None])[0]
        extracted["currency"] = params.get("cu", ["INR"])[0]
        extracted["transaction_note"] = params.get("tn", [None])[0]
        extracted["transaction_ref"] = params.get("tr", [None])[0]
        extracted["merchant_code"] = params.get("mc", [None])[0]
    else:
        vpa_match = UPI_ID_RE.search(input_text)
        if vpa_match:
            extracted["payee_vpa"] = vpa_match.group(1)
        amt_match = AMOUNT_RE.search(input_text)
        if amt_match:
            extracted["amount"] = amt_match.group(1)

    lowered = input_text.lower()
    vpa = (extracted["payee_vpa"] or "").lower()
    payee_name = (extracted["payee_name"] or "").lower()
    note = (extracted["transaction_note"] or "").lower()

    # Detect collect / receive trickery
    collect_indicators = (
        request_type_hint == "collect"
        or "collect" in lowered
        or "enter your upi pin" in lowered
        or "enter upi pin" in lowered
        or "pin daal" in lowered
        or "पिन" in input_text
    )
    receive_lure = any(
        kw in lowered
        for kw in ("receive", "cashback", "refund", "prize", "lottery", "reward", "claim", "credit", "paane", "प्राप्त")
    )

    if collect_indicators and receive_lure:
        extracted["detected_flow"] = "suspicious_collect_lure"
        signals.append(
            DetectedSignal(
                code="UPI_COLLECT_RECEIVE_TRAP",
                label="Fake 'Receive Money via PIN/Collect' Scam",
                severity="critical",
                description="Message asks you to approve a collect request or enter your UPI PIN to receive money/refund/cashback. Entering a UPI PIN ALWAYS sends money out.",
                matched_text=input_text[:120],
                weight=42.0,
            )
        )
    elif collect_indicators:
        extracted["detected_flow"] = "collect"
        signals.append(
            DetectedSignal(
                code="UPI_COLLECT_REQUEST",
                label="UPI Collect Request Detected",
                severity="medium",
                description="Collect requests ask you to authorize a debit. Only approve if you personally initiated the purchase.",
                matched_text=extracted["payee_vpa"],
                weight=16.0,
            )
        )
    elif extracted["upi_uri_found"]:
        extracted["detected_flow"] = "pay_intent"

    # Check suspicious keywords in VPA, Payee Name, or Note
    combined_meta = f"{vpa} {payee_name} {note}"
    matched_kw = [kw for kw in SUSPICIOUS_PAYEE_KEYWORDS if kw in combined_meta]
    if matched_kw:
        signals.append(
            DetectedSignal(
                code="UPI_SUSPICIOUS_PAYEE_METADATA",
                label="Suspicious Keywords in Payee / Note",
                severity="high",
                description=f"Payee VPA, name, or note references '{', '.join(matched_kw[:3])}', common in impersonation/prize scams.",
                matched_text=extracted["payee_vpa"] or extracted["payee_name"],
                weight=35.0,
            )
        )

    # Personal PSP handle masquerading as business/government/refund without merchant code
    if vpa and "@" in vpa:
        handle = vpa.split("@", 1)[1]
        if handle in PERSONAL_PSP_HANDLES and not extracted["merchant_code"] and matched_kw:
            signals.append(
                DetectedSignal(
                    code="UPI_PERSONAL_HANDLE_IMPERSONATION",
                    label="Personal UPI Handle Claiming Official/Brand Identity",
                    severity="critical",
                    description=f"VPA '{vpa}' uses a consumer handle (@{handle}) with no merchant code while claiming brand/reward/official wording.",
                    matched_text=vpa,
                    weight=32.0,
                )
            )

    # Mismatch against user-provided expected payee name
    if expected_payee_name and extracted["payee_name"]:
        exp_tokens = set(re.findall(r"[a-z0-9]+", expected_payee_name.lower()))
        act_tokens = set(re.findall(r"[a-z0-9]+", payee_name))
        if exp_tokens and act_tokens and exp_tokens.isdisjoint(act_tokens):
            signals.append(
                DetectedSignal(
                    code="UPI_PAYEE_NAME_MISMATCH",
                    label="Payee Name Mismatch",
                    severity="high",
                    description=f"Expected payee '{expected_payee_name}', but payment request lists '{extracted['payee_name']}'.",
                    matched_text=extracted["payee_name"],
                    weight=30.0,
                )
            )
    elif expected_payee_name and not extracted["payee_name"]:
        limitations.append("Payee display name (pn) was absent in the input, so name mismatch could not be verified.")

    # High-value or preset non-editable amount check
    if extracted["amount"]:
        try:
            amt_val = float(str(extracted["amount"]).replace(",", ""))
            if amt_val >= 5000:
                signals.append(
                    DetectedSignal(
                        code="UPI_HIGH_AMOUNT",
                        label=f"High Preset Transaction Amount (INR {amt_val:,.2f})",
                        severity="medium",
                        description="Verify the recipient in person or via an official app before authorizing large UPI transfers.",
                        matched_text=str(extracted["amount"]),
                        weight=12.0,
                    )
                )
        except ValueError:
            pass

    if not extracted["payee_vpa"]:
        limitations.append("No explicit UPI ID (user@bank) or upi://pay URI was found; analysis relied on message context.")

    return {
        "extracted": extracted,
        "signals": signals,
        "limitations": limitations,
    }

"""Multilingual (English, Hindi, Hinglish) explainable pattern detector with character highlight spans."""

from __future__ import annotations

import re
from dataclasses import dataclass

from app.schemas.analysis import DetectedSignal, HighlightedSpan, SeverityType


@dataclass(frozen=True)
class PatternRule:
    code: str
    label: str
    category: str
    severity: SeverityType
    weight: float
    description: str
    patterns: tuple[str, ...]


SCAM_PATTERN_RULES: tuple[PatternRule, ...] = (
    PatternRule(
        code="FAKE_KYC_THREAT",
        label="Fake KYC / Account Freeze Threat",
        category="fake_kyc",
        severity="high",
        weight=22.0,
        description="Threatens account, SIM, or card suspension unless KYC/PAN/Aadhaar is updated urgently.",
        patterns=(
            r"\b(?:kyc|pan|aadhaar|aadhar)\b.{0,35}\b(?:pending|expired|suspend(?:ed)?|block(?:ed)?|freeze|deactivat(?:e|ed)|update|verify|adhoora|band)\b",
            r"\b(?:account|khata|sim|fastag|card)\b.{0,30}\b(?:block(?:ed)?|suspend(?:ed)?|blacklist(?:ed)?|band ho|kat di|deactivat(?:e|ed))\b",
            r"केवाईसी|खाता\s*(?:आज\s*)?बंद|ब्लॉक\s*(?:हो|कर\s*दिया)|सिम\s*बंद|ब्लैकलिस्ट",
        ),
    ),
    PatternRule(
        code="URGENCY_COERCION",
        label="Artificial Urgency / Fear Pressure",
        category="urgency",
        severity="medium",
        weight=12.0,
        description="Creates artificial panic or tight deadlines to prevent careful verification.",
        patterns=(
            r"\b(?:urgent|immediately|right now|today only|within \d+\s*(?:min|minute|minutes|hour|hours|hrs)|final warning|turant|abhi|jaldi|aaj raat)\b",
            r"तुरंत|अभी|जल्दी|24 घंटे|2 घंटे|आज रात",
        ),
    ),
    PatternRule(
        code="LOTTERY_PRIZE_LURE",
        label="Lottery / Prize / Fee-to-Claim Lure",
        category="lottery_scam",
        severity="critical",
        weight=38.0,
        description="Claims an unexpected lottery win, lucky draw, or prize requiring an upfront fee or tax.",
        patterns=(
            r"\b(?:congratulations|badhai ho|lucky draw|lucky winner|kbc|jackpot|won rs|won ₹|prize money|processing fee|registration fee|clearance fee|cashback mila)\b",
            r"बधाई हो|लकी\s*ड्रॉ|लॉटरी|इनाम|प्रोसेसिंग\s*फीस|जीते\s*हैं",
        ),
    ),
    PatternRule(
        code="UPI_PIN_TO_RECEIVE",
        label="UPI PIN / QR Coercion to Receive Money",
        category="upi_collect_scam",
        severity="critical",
        weight=34.0,
        description="Falsely instructs you to enter a UPI PIN, accept a collect request, or scan a QR code to receive money.",
        patterns=(
            r"\b(?:enter|type|daal(?:ein|o|na)?)\b.{0,25}\b(?:upi\s*pin|pin)\b.{0,25}\b(?:receive|claim|credit|cashback|refund|paise|paisa|aa jayega)\b",
            r"\b(?:receive|claim|credit|cashback|refund|paise|paisa|reward|prize)\b.{0,40}\b(?:upi\s*pin|pin)\b.{0,15}\b(?:daal(?:ein|o|na)?|enter|type)\b",
            r"\b(?:scan|accept)\b.{0,25}\b(?:qr|collect request|request)\b.{0,25}\b(?:receive|cashback|refund|advance|credit)\b",
            r"(?:पैसे|कैशबैक|रिफंड|रुपये)\s*(?:प्राप्त|पाने|लेने)\s*के\s*लिए.{0,30}(?:पिन|pin|कलेक्ट|qr)",
        ),
    ),
    PatternRule(
        code="CREDENTIAL_OTP_HARVEST",
        label="OTP / PIN / CVV / Card Harvesting",
        category="account_takeover",
        severity="critical",
        weight=28.0,
        description="Requests sensitive authentication secrets (OTP, PIN, CVV, MPIN, password) that legitimate institutions never ask for.",
        patterns=(
            r"\b(?:share|send|forward|tell|enter|update|batayein|bhejein|daalein)\b.{0,30}\b(?:otp|cvv|mpin|atm pin|netbanking password|6-digit|verification code|card details)\b",
            r"(?:ओटीपी|otp|एटीएम\s*पिन|cvv|कार्ड\s*विवरण|6\s*अंकों\s*का\s*कोड)\s*(?:बताएं|भेजें|डालें|दर्ज\s*करें)",
        ),
    ),
    PatternRule(
        code="IMPERSONATION_AUTHORITY",
        label="Authority / Law Enforcement / Utility Impersonation",
        category="impersonation",
        severity="high",
        weight=20.0,
        description="Claims to be police, CBI, customs, TRAI, tax dept, or electricity board threatening arrest or disconnection.",
        patterns=(
            r"\b(?:cbi|cyber cell|customs|arrest warrant|digital arrest|court summon|trai|bijli vibhag|electricity power will be disconnected|drugs|money laundering)\b",
            r"गिरफ्तारी|पुलिस\s*अधिकारी|साइबर\s*पुलिस|अवैध\s*सामान|बिजली\s*काट|वीडियो\s*कॉल\s*पर",
        ),
    ),
    PatternRule(
        code="REMOTE_ACCESS_APP",
        label="Remote Screen-Sharing App Coercion",
        category="remote_access_scam",
        severity="critical",
        weight=28.0,
        description="Asks you to install remote-control apps (AnyDesk, TeamViewer, QuickSupport) that give scammers full device control.",
        patterns=(
            r"\b(?:anydesk|teamviewer|quicksupport|rustdesk|screen\s*share)\b",
            r"anydesk|teamviewer|quicksupport",
        ),
    ),
    PatternRule(
        code="JOB_INVESTMENT_BAIT",
        label="Unrealistic Job / Task / Investment Return Bait",
        category="job_scam",
        severity="high",
        weight=18.0,
        description="Promises high daily income for simple likes/tasks or guaranteed stock/crypto returns after a deposit.",
        patterns=(
            r"\b(?:earn rs|kamayein|part[- ]time job|work from home|youtube video like|telegram task|guaranteed.*profit|sure shot profit|double returns|crypto doubling)\b",
            r"घर\s*बैठे.{0,20}कमाएं|टेलीग्राम\s*टास्क|100%\s*मुनाफा|निवेश\s*करें",
        ),
    ),
)

SAFE_AWARENESS_PATTERNS: tuple[str, ...] = (
    r"\bnever share your otp\b",
    r"\bnever enter your upi pin to receive\b",
    r"\bbank never asks for\b",
    r"\bdo not share your otp\b",
    r"\bif this was you, you can safely ignore\b",
    r"kisi ke sath apna otp.*share na karein",
    r"कभी\s*किसी\s*को\s*न\s*बताएं",
    r"साझा\s*न\s*करें",
)

URL_EXTRACT_RE = re.compile(r"https?://[^\s<>'\"()]+", re.IGNORECASE)
UPI_EXTRACT_RE = re.compile(r"upi://pay\?[^\s<>'\"]+", re.IGNORECASE)


def extract_urls_from_text(text: str) -> list[str]:
    return list(dict.fromkeys(URL_EXTRACT_RE.findall(text)))


def extract_upi_uris_from_text(text: str) -> list[str]:
    return list(dict.fromkeys(UPI_EXTRACT_RE.findall(text)))


def detect_language_hint(text: str) -> str:
    if re.search(r"[\u0900-\u097F]", text):
        return "hi"
    hinglish_markers = (
        "aapka", "turant", "karein", "bhejein", "paise", "paisa", "khata", "bijli", "bhai", "rupaye", "kamayein", "daalein"
    )
    lowered = text.lower()
    if any(marker in lowered for marker in hinglish_markers):
        return "hinglish"
    return "en"


def analyze_text_signals(text: str) -> dict:
    """Detect suspicious multilingual phrases and return signals + exact highlight spans."""
    signals: list[DetectedSignal] = []
    spans: list[HighlightedSpan] = []
    seen_spans: set[tuple[int, int]] = set()
    category_scores: dict[str, float] = {}

    for rule in SCAM_PATTERN_RULES:
        matched_snippets: list[str] = []
        for pattern in rule.patterns:
            for match in re.finditer(pattern, text, re.IGNORECASE | re.UNICODE):
                start, end = match.span()
                snippet = match.group(0).strip()
                if not snippet:
                    continue
                # Skip credential/PIN matches when preceded by explicit negation ("never share your OTP", "do not enter PIN")
                if rule.code in {"CREDENTIAL_OTP_HARVEST", "UPI_PIN_TO_RECEIVE"}:
                    prefix = text[max(0, start - 16) : start].lower()
                    if re.search(r"(?:never|do not|don't|dont|not)\s+$", prefix):
                        continue
                matched_snippets.append(snippet)
                if (start, end) not in seen_spans:
                    seen_spans.add((start, end))
                    spans.append(
                        HighlightedSpan(
                            start=start,
                            end=end,
                            text=snippet,
                            reason=rule.label,
                            severity=rule.severity,
                        )
                    )
        if matched_snippets:
            signals.append(
                DetectedSignal(
                    code=rule.code,
                    label=rule.label,
                    severity=rule.severity,
                    description=rule.description,
                    matched_text=matched_snippets[0][:140],
                    weight=rule.weight,
                )
            )
            category_scores[rule.category] = category_scores.get(rule.category, 0.0) + rule.weight

    has_safety_warning = any(re.search(pat, text, re.IGNORECASE) for pat in SAFE_AWARENESS_PATTERNS)
    if has_safety_warning and not any(s.severity == "critical" for s in signals):
        signals.append(
            DetectedSignal(
                code="SECURITY_ADVISORY_LANGUAGE",
                label="Security Warning / Anti-Fraud Advisory Language",
                severity="info",
                description="Message contains standard warning language advising you NOT to share OTP/PIN.",
                matched_text=None,
                weight=-12.0,
            )
        )

    spans.sort(key=lambda sp: sp.start)
    primary_category = (
        max(category_scores.items(), key=lambda item: item[1])[0]
        if category_scores
        else "general"
    )

    return {
        "signals": signals,
        "highlighted_spans": spans,
        "primary_category": primary_category,
        "language_hint": detect_language_hint(text),
        "has_safety_warning": has_safety_warning,
        "extracted_urls": extract_urls_from_text(text),
        "extracted_upi_uris": extract_upi_uris_from_text(text),
    }

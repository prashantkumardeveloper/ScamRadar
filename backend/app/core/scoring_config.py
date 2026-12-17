"""Configurable thresholds and signal weights for ScamRadar's Risk Scoring Engine."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class ScoringConfig:
    # Verdict thresholds (0 - 100)
    suspicious_threshold: int = 30
    likely_scam_threshold: int = 65

    # Component blending caps
    ml_max_contribution: float = 42.0
    pattern_max_contribution: float = 55.0
    url_max_contribution: float = 65.0
    upi_max_contribution: float = 65.0

    # Safe-signal dampening when no high-risk flags exist
    safe_dampening_cap: float = 12.0

    # Suspicious TLDs commonly abused in credential/KYC phishing
    suspicious_tlds: tuple[str, ...] = (
        "xyz",
        "top",
        "click",
        "buzz",
        "tk",
        "ml",
        "ga",
        "cf",
        "gq",
        "loan",
        "work",
        "vip",
        "icu",
        "cam",
        "cfd",
    )

    # Known URL shortener domains
    url_shorteners: tuple[str, ...] = (
        "bit.ly",
        "tinyurl.com",
        "t.co",
        "rb.gy",
        "cutt.ly",
        "shorturl.at",
        "is.gd",
        "ow.ly",
        "goo.gl",
        "tiny.cc",
        "rebrand.ly",
    )

    # Official brands frequently impersonated in Indian & global scams (used for typosquatting checks)
    protected_brands: dict[str, tuple[str, ...]] = None  # initialized in __post_init__

    def __post_init__(self) -> None:
        if self.protected_brands is None:
            object.__setattr__(
                self,
                "protected_brands",
                {
                    "sbi": ("sbi.co.in", "onlinesbi.sbi", "bank.sbi"),
                    "hdfc": ("hdfcbank.com", "hdfc.com"),
                    "icici": ("icicibank.com",),
                    "axis": ("axisbank.com",),
                    "kotak": ("kotak.com",),
                    "bob": ("bankofbaroda.in",),
                    "paytm": ("paytm.com",),
                    "phonepe": ("phonepe.com",),
                    "gpay": ("pay.google.com",),
                    "npci": ("npci.org.in",),
                    "uidai": ("uidai.gov.in", "myaadhaar.uidai.gov.in"),
                    "incometax": ("incometax.gov.in",),
                    "irctc": ("irctc.co.in",),
                    "indiapost": ("indiapost.gov.in",),
                    "amazon": ("amazon.in", "amazon.com"),
                    "flipkart": ("flipkart.com",),
                    "netflix": ("netflix.com",),
                    "airtel": ("airtel.in",),
                    "jio": ("jio.com",),
                    "trai": ("trai.gov.in",),
                },
            )


DEFAULT_SCORING_CONFIG = ScoringConfig()

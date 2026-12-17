"""Schemas for scam analysis endpoints across message, URL, UPI, QR, and screenshot."""

from __future__ import annotations

from datetime import datetime
from typing import Any, Literal
from pydantic import BaseModel, Field


VerdictType = Literal["Safe", "Suspicious", "Likely Scam"]
SeverityType = Literal["low", "medium", "high", "critical", "info"]


class DetectedSignal(BaseModel):
    code: str
    label: str
    severity: SeverityType
    description: str
    matched_text: str | None = None
    weight: float = 0.0


class HighlightedSpan(BaseModel):
    start: int
    end: int
    text: str
    reason: str
    severity: SeverityType


class MLInsight(BaseModel):
    ml_available: bool
    scam_probability: float | None = None
    model_name: str | None = None
    top_indicators: list[dict[str, Any]] = Field(default_factory=list)


class OfficialReportingInfo(BaseModel):
    disclaimer: str
    summary_template: str
    portals: list[dict[str, str]]


class RiskAnalysisResponse(BaseModel):
    scan_type: Literal["message", "url", "upi", "qr", "screenshot"]
    risk_score: int = Field(..., ge=0, le=100)
    verdict: VerdictType
    risk_category: str
    detected_signals: list[DetectedSignal]
    highlighted_spans: list[HighlightedSpan] = Field(default_factory=list)
    explanation: str
    recommended_actions: list[str]
    analysis_limitations: list[str]
    ml_insight: MLInsight | None = None
    metadata: dict[str, Any] = Field(default_factory=dict)
    official_reporting: OfficialReportingInfo
    saved_scan_id: str | None = None
    analyzed_at: datetime


class MessageAnalyzeRequest(BaseModel):
    message: str = Field(..., min_length=3, max_length=8000)
    channel: Literal["sms", "whatsapp", "email", "payment_alert", "other"] = "sms"
    save_to_history: bool = False


class URLAnalyzeRequest(BaseModel):
    url: str = Field(..., min_length=4, max_length=2048)
    save_to_history: bool = False


class UPIAnalyzeRequest(BaseModel):
    input_text: str = Field(..., min_length=3, max_length=4000)
    expected_payee_name: str | None = Field(default=None, max_length=120)
    request_type_hint: Literal["unknown", "pay", "collect"] = "unknown"
    save_to_history: bool = False


class SaveScanRequest(BaseModel):
    scan_type: Literal["message", "url", "upi", "qr", "screenshot"]
    input_preview: str = Field(..., min_length=1, max_length=500)
    risk_score: int = Field(..., ge=0, le=100)
    verdict: VerdictType
    risk_category: str = Field(..., min_length=1, max_length=64)
    detected_signals: list[dict[str, Any]] = Field(default_factory=list)
    explanation: str
    recommended_actions: list[str] = Field(default_factory=list)
    analysis_limitations: list[str] = Field(default_factory=list)
    is_saved_report: bool = True
    report_notes: str | None = Field(default=None, max_length=2000)

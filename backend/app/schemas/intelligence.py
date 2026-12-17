"""Schemas for Scam Intelligence dashboard and anonymized template reporting."""

from __future__ import annotations

from datetime import datetime
from pydantic import BaseModel, Field


class ScamTemplateOut(BaseModel):
    id: str
    title: str
    anonymized_text: str
    category: str
    language: str
    verdict: str
    risk_score: int
    warning_signals: list[str]
    report_count: int
    is_demo: bool
    last_reported_at: datetime

    model_config = {"from_attributes": True}


class ReportCommunityTemplateRequest(BaseModel):
    title: str = Field(..., min_length=4, max_length=160)
    raw_text: str = Field(..., min_length=10, max_length=4000)
    category: str = Field(..., min_length=2, max_length=64)
    language: str = Field(default="en", pattern="^(en|hi|hinglish)$")
    consent_to_anonymized_publish: bool


class IntelligenceSummaryOut(BaseModel):
    total_templates: int
    total_reports: int
    categories: list[dict]
    top_warning_signals: list[dict]
    templates: list[ScamTemplateOut]

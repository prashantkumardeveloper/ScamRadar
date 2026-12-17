"""Schemas for Trusted Circle contacts and user-confirmed alerts."""

from __future__ import annotations

from datetime import datetime
from pydantic import BaseModel, EmailStr, Field


class TrustedContactCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    relationship_label: str = Field(..., min_length=2, max_length=64)
    email: EmailStr
    phone: str | None = Field(default=None, max_length=32)


class TrustedContactOut(BaseModel):
    id: str
    name: str
    relationship_label: str
    email: EmailStr
    phone: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class TrustedAlertCreate(BaseModel):
    contact_id: str
    scan_type: str = Field(..., min_length=2, max_length=32)
    verdict: str = Field(..., min_length=2, max_length=32)
    risk_score: int = Field(..., ge=0, le=100)
    summary: str = Field(..., min_length=10, max_length=3000)
    user_confirmed: bool = Field(..., description="Must be explicitly true by user confirmation.")


class TrustedAlertOut(BaseModel):
    id: str
    contact_id: str
    scan_type: str
    verdict: str
    risk_score: int
    summary: str
    user_confirmed: bool
    delivery_status: str
    created_at: datetime

    model_config = {"from_attributes": True}

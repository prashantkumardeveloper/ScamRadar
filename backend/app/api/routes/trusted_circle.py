"""Trusted Circle contacts and explicit user-confirmed second-opinion alerts."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import TrustedAlert, TrustedContact, User
from app.db.session import get_db
from app.schemas.trusted_circle import (
    TrustedAlertCreate,
    TrustedAlertOut,
    TrustedContactCreate,
    TrustedContactOut,
)
from app.services.email_service import send_trusted_circle_email

router = APIRouter(prefix="/trusted-circle", tags=["trusted-circle"])


@router.get("/contacts", response_model=list[TrustedContactOut])
def list_contacts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[TrustedContactOut]:
    rows = (
        db.query(TrustedContact)
        .filter(TrustedContact.user_id == current_user.id)
        .order_by(desc(TrustedContact.created_at))
        .all()
    )
    return [TrustedContactOut.model_validate(r) for r in rows]


@router.post("/contacts", response_model=TrustedContactOut, status_code=status.HTTP_201_CREATED)
def add_contact(
    payload: TrustedContactCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TrustedContactOut:
    contact = TrustedContact(
        user_id=current_user.id,
        name=payload.name.strip(),
        relationship_label=payload.relationship_label.strip(),
        email=payload.email.strip().lower(),
        phone=payload.phone.strip() if payload.phone else None,
    )
    db.add(contact)
    db.commit()
    db.refresh(contact)
    return TrustedContactOut.model_validate(contact)


@router.delete("/contacts/{contact_id}")
def remove_contact(
    contact_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    contact = (
        db.query(TrustedContact)
        .filter(TrustedContact.id == contact_id, TrustedContact.user_id == current_user.id)
        .first()
    )
    if not contact:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Trusted contact not found.")
    db.delete(contact)
    db.commit()
    return {"message": "Trusted contact removed."}


@router.get("/alerts", response_model=list[TrustedAlertOut])
def list_alerts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[TrustedAlertOut]:
    rows = (
        db.query(TrustedAlert)
        .filter(TrustedAlert.user_id == current_user.id)
        .order_by(desc(TrustedAlert.created_at))
        .limit(50)
        .all()
    )
    return [TrustedAlertOut.model_validate(r) for r in rows]


@router.post("/alerts", response_model=TrustedAlertOut, status_code=status.HTTP_201_CREATED)
def send_second_opinion_alert(
    payload: TrustedAlertCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TrustedAlertOut:
    if not payload.user_confirmed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Explicit user confirmation is required before sending a Trusted Circle alert.",
        )

    contact = (
        db.query(TrustedContact)
        .filter(TrustedContact.id == payload.contact_id, TrustedContact.user_id == current_user.id)
        .first()
    )
    if not contact:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Trusted contact not found.")

    delivery_status = send_trusted_circle_email(
        recipient_email=contact.email,
        recipient_name=contact.name,
        sender_name=current_user.full_name,
        scan_type=payload.scan_type,
        verdict=payload.verdict,
        risk_score=payload.risk_score,
        summary=payload.summary,
    )

    alert = TrustedAlert(
        user_id=current_user.id,
        contact_id=contact.id,
        scan_type=payload.scan_type,
        verdict=payload.verdict,
        risk_score=payload.risk_score,
        summary=payload.summary,
        user_confirmed=True,
        delivery_status=delivery_status,
    )
    db.add(alert)
    db.commit()
    db.refresh(alert)
    return TrustedAlertOut.model_validate(alert)

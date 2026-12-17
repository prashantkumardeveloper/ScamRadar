"""Opt-in user scan history and saved reports endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import ScanHistory, User
from app.db.session import get_db
from app.schemas.analysis import SaveScanRequest

router = APIRouter(prefix="/history", tags=["history"])


class UpdateHistoryNoteRequest(BaseModel):
    is_saved_report: bool | None = None
    report_notes: str | None = Field(default=None, max_length=2000)


@router.get("")
def list_history(
    scan_type: str | None = Query(default=None),
    verdict: str | None = Query(default=None),
    saved_only: bool = Query(default=False),
    search: str | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    query = db.query(ScanHistory).filter(ScanHistory.user_id == current_user.id)
    if scan_type:
        query = query.filter(ScanHistory.scan_type == scan_type)
    if verdict:
        query = query.filter(ScanHistory.verdict == verdict)
    if saved_only:
        query = query.filter(ScanHistory.is_saved_report.is_(True))
    if search:
        like_pat = f"%{search.strip()}%"
        query = query.filter(ScanHistory.input_preview.ilike(like_pat))

    rows = query.order_by(desc(ScanHistory.created_at)).limit(limit).all()
    return [
        {
            "id": r.id,
            "scan_type": r.scan_type,
            "input_preview": r.input_preview,
            "risk_score": r.risk_score,
            "verdict": r.verdict,
            "risk_category": r.risk_category,
            "detected_signals": r.detected_signals,
            "explanation": r.explanation,
            "recommended_actions": r.recommended_actions,
            "analysis_limitations": r.analysis_limitations,
            "is_saved_report": r.is_saved_report,
            "report_notes": r.report_notes,
            "created_at": r.created_at.isoformat(),
        }
        for r in rows
    ]


@router.post("", status_code=status.HTTP_201_CREATED)
def save_scan_record(
    payload: SaveScanRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    record = ScanHistory(
        user_id=current_user.id,
        scan_type=payload.scan_type,
        input_preview=payload.input_preview[:480],
        risk_score=payload.risk_score,
        verdict=payload.verdict,
        risk_category=payload.risk_category,
        detected_signals=payload.detected_signals,
        explanation=payload.explanation,
        recommended_actions=payload.recommended_actions,
        analysis_limitations=payload.analysis_limitations,
        is_saved_report=payload.is_saved_report,
        report_notes=payload.report_notes,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return {"id": record.id, "message": "Scan saved to your private history."}


@router.patch("/{scan_id}")
def update_scan_record(
    scan_id: str,
    payload: UpdateHistoryNoteRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    record = (
        db.query(ScanHistory)
        .filter(ScanHistory.id == scan_id, ScanHistory.user_id == current_user.id)
        .first()
    )
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scan record not found.")

    if payload.is_saved_report is not None:
        record.is_saved_report = payload.is_saved_report
    if payload.report_notes is not None:
        record.report_notes = payload.report_notes

    db.commit()
    return {"id": record.id, "is_saved_report": record.is_saved_report, "report_notes": record.report_notes}


@router.delete("/{scan_id}")
def delete_scan_record(
    scan_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    record = (
        db.query(ScanHistory)
        .filter(ScanHistory.id == scan_id, ScanHistory.user_id == current_user.id)
        .first()
    )
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scan record not found.")
    db.delete(record)
    db.commit()
    return {"message": "Scan record deleted."}


@router.delete("")
def clear_all_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    deleted = db.query(ScanHistory).filter(ScanHistory.user_id == current_user.id).delete()
    db.commit()
    return {"deleted_count": deleted, "message": "All scan history cleared."}

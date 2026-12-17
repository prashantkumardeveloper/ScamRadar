"""Authenticated User Dashboard summary & analytics endpoint."""

from __future__ import annotations

from collections import Counter

from fastapi import APIRouter, Depends
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import ScanHistory, TrustedContact, User
from app.db.session import get_db

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/summary")
def get_dashboard_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    scans = (
        db.query(ScanHistory)
        .filter(ScanHistory.user_id == current_user.id)
        .order_by(desc(ScanHistory.created_at))
        .all()
    )
    trusted_count = db.query(TrustedContact).filter(TrustedContact.user_id == current_user.id).count()

    verdict_counts = Counter(s.verdict for s in scans)
    category_counts = Counter(s.risk_category for s in scans)
    scan_type_counts = Counter(s.scan_type for s in scans)

    return {
        "total_scans": len(scans),
        "scam_detections": verdict_counts.get("Likely Scam", 0),
        "suspicious_detections": verdict_counts.get("Suspicious", 0),
        "safe_detections": verdict_counts.get("Safe", 0),
        "saved_reports_count": sum(1 for s in scans if s.is_saved_report),
        "trusted_contacts_count": trusted_count,
        "auto_save_history": current_user.auto_save_history,
        "verdict_distribution": [
            {"name": "Safe", "value": verdict_counts.get("Safe", 0)},
            {"name": "Suspicious", "value": verdict_counts.get("Suspicious", 0)},
            {"name": "Likely Scam", "value": verdict_counts.get("Likely Scam", 0)},
        ],
        "category_distribution": [
            {"category": k, "count": v} for k, v in category_counts.most_common(6)
        ],
        "scan_type_distribution": [
            {"type": k, "count": v} for k, v in scan_type_counts.most_common()
        ],
        "recent_scans": [
            {
                "id": s.id,
                "scan_type": s.scan_type,
                "input_preview": s.input_preview,
                "risk_score": s.risk_score,
                "verdict": s.verdict,
                "risk_category": s.risk_category,
                "is_saved_report": s.is_saved_report,
                "created_at": s.created_at.isoformat(),
            }
            for s in scans[:8]
        ],
    }

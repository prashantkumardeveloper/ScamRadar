"""Scam Intelligence Dashboard routes with PII anonymization and duplicate grouping."""

from __future__ import annotations

from collections import Counter
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc, or_
from sqlalchemy.orm import Session

from app.api.deps import get_optional_user
from app.db.models import ScamTemplate, User
from app.db.session import get_db
from app.schemas.intelligence import (
    IntelligenceSummaryOut,
    ReportCommunityTemplateRequest,
    ScamTemplateOut,
)
from app.services.risk_engine import evaluate_message
from app.services.seed_service import (
    anonymize_scam_text,
    compute_template_signature,
    seed_demo_templates,
)

router = APIRouter(prefix="/intelligence", tags=["scam-intelligence"])


@router.get("", response_model=IntelligenceSummaryOut)
def get_scam_intelligence(
    search: str | None = Query(default=None),
    category: str | None = Query(default=None),
    language: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> IntelligenceSummaryOut:
    seed_demo_templates(db)

    all_rows = db.query(ScamTemplate).all()
    cat_counter: Counter[str] = Counter()
    sig_counter: Counter[str] = Counter()
    total_reports = 0

    for row in all_rows:
        cat_counter[row.category] += row.report_count
        total_reports += row.report_count
        for sig in row.warning_signals or []:
            sig_counter[sig] += row.report_count

    query = db.query(ScamTemplate)
    if category and category != "all":
        query = query.filter(ScamTemplate.category == category)
    if language and language != "all":
        query = query.filter(ScamTemplate.language == language)
    if search:
        pat = f"%{search.strip()}%"
        query = query.filter(
            or_(ScamTemplate.title.ilike(pat), ScamTemplate.anonymized_text.ilike(pat))
        )

    filtered = query.order_by(desc(ScamTemplate.report_count), desc(ScamTemplate.last_reported_at)).all()

    return IntelligenceSummaryOut(
        total_templates=len(all_rows),
        total_reports=total_reports,
        categories=[{"category": k, "count": v} for k, v in cat_counter.most_common()],
        top_warning_signals=[{"signal": k, "count": v} for k, v in sig_counter.most_common(8)],
        templates=[ScamTemplateOut.model_validate(item) for item in filtered],
    )


@router.post("/report", response_model=ScamTemplateOut, status_code=status.HTTP_201_CREATED)
def report_anonymized_template(
    payload: ReportCommunityTemplateRequest,
    current_user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> ScamTemplateOut:
    if not payload.consent_to_anonymized_publish:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Explicit consent is required to publish an anonymized template to the community intelligence feed.",
        )

    anonymized = anonymize_scam_text(payload.raw_text)
    sig_hash = compute_template_signature(anonymized)

    existing = db.query(ScamTemplate).filter(ScamTemplate.signature_hash == sig_hash).first()
    if existing:
        existing.report_count += 1
        existing.last_reported_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(existing)
        return ScamTemplateOut.model_validate(existing)

    analysis = evaluate_message(payload.raw_text)
    new_template = ScamTemplate(
        signature_hash=sig_hash,
        title=payload.title.strip(),
        anonymized_text=anonymized,
        category=payload.category.strip(),
        language=payload.language,
        verdict=analysis.verdict,
        risk_score=analysis.risk_score,
        warning_signals=[s.label for s in analysis.detected_signals[:5]],
        report_count=1,
        is_demo=False,
    )
    db.add(new_template)
    db.commit()
    db.refresh(new_template)
    return ScamTemplateOut.model_validate(new_template)

"""Health-check and ML evaluation transparency endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.db.session import get_db
from app.services.cache_service import cache_service
from app.services.ml_service import ml_service
from app.services.ocr_service import is_tesseract_available

router = APIRouter(tags=["health"])


@router.get("/health")
def health_check(db: Session = Depends(get_db)) -> dict:
    settings = get_settings()
    db_ok = False
    try:
        db.execute(text("SELECT 1"))
        db_ok = True
    except Exception:
        db_ok = False

    return {
        "status": "ok" if db_ok else "degraded",
        "app": settings.APP_NAME,
        "tagline": settings.APP_TAGLINE,
        "environment": settings.APP_ENV,
        "services": {
            "database": "connected" if db_ok else "unavailable",
            "redis_cache": "connected" if cache_service.is_available else "unavailable_graceful_fallback",
            "ml_classifier": "loaded" if ml_service.is_available else "unavailable_rule_only_mode",
            "server_ocr_tesseract": "available" if is_tesseract_available() else "unavailable_use_client_ocr",
        },
    }


@router.get("/ml/metrics")
def get_ml_metrics() -> dict:
    return {
        "ml_available": ml_service.is_available,
        "metadata": ml_service.get_metadata(),
        "metrics": ml_service.get_metrics(),
    }

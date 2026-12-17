"""Core analysis routes: Message, URL, UPI, QR Code, and Screenshot OCR."""

from __future__ import annotations

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.api.deps import get_optional_user
from app.db.models import ScanHistory, User
from app.db.session import get_db
from app.schemas.analysis import (
    MessageAnalyzeRequest,
    RiskAnalysisResponse,
    UPIAnalyzeRequest,
    URLAnalyzeRequest,
)
from app.services.ocr_service import extract_text_from_screenshot
from app.services.qr_service import decode_qr_bytes
from app.services.risk_engine import evaluate_message, evaluate_upi, evaluate_url

router = APIRouter(prefix="/analyze", tags=["analysis"])

MAX_IMAGE_BYTES = 8 * 1024 * 1024  # 8 MB upload limit


def _persist_scan_if_opted_in(
    db: Session,
    user: User | None,
    save_requested: bool,
    preview: str,
    result: RiskAnalysisResponse,
) -> RiskAnalysisResponse:
    if not user:
        return result
    if not (save_requested or user.auto_save_history):
        return result

    record = ScanHistory(
        user_id=user.id,
        scan_type=result.scan_type,
        input_preview=preview[:480],
        risk_score=result.risk_score,
        verdict=result.verdict,
        risk_category=result.risk_category,
        detected_signals=[sig.model_dump() for sig in result.detected_signals],
        explanation=result.explanation,
        recommended_actions=result.recommended_actions,
        analysis_limitations=result.analysis_limitations,
        is_saved_report=save_requested,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    result.saved_scan_id = record.id
    return result


@router.post("/message", response_model=RiskAnalysisResponse)
def analyze_message_endpoint(
    payload: MessageAnalyzeRequest,
    current_user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> RiskAnalysisResponse:
    result = evaluate_message(payload.message, channel=payload.channel, scan_type="message")
    return _persist_scan_if_opted_in(db, current_user, payload.save_to_history, payload.message, result)


@router.post("/url", response_model=RiskAnalysisResponse)
def analyze_url_endpoint(
    payload: URLAnalyzeRequest,
    current_user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> RiskAnalysisResponse:
    result = evaluate_url(payload.url, scan_type="url")
    return _persist_scan_if_opted_in(db, current_user, payload.save_to_history, payload.url, result)


@router.post("/upi", response_model=RiskAnalysisResponse)
def analyze_upi_endpoint(
    payload: UPIAnalyzeRequest,
    current_user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> RiskAnalysisResponse:
    result = evaluate_upi(
        payload.input_text,
        expected_payee_name=payload.expected_payee_name,
        request_type_hint=payload.request_type_hint,
        scan_type="upi",
    )
    return _persist_scan_if_opted_in(db, current_user, payload.save_to_history, payload.input_text, result)


@router.post("/qr", response_model=RiskAnalysisResponse)
async def analyze_qr_endpoint(
    file: UploadFile = File(...),
    save_to_history: bool = Form(False),
    current_user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> RiskAnalysisResponse:
    raw = await file.read()
    if len(raw) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, detail="Image exceeds 8 MB limit.")

    decoded = decode_qr_bytes(raw)
    if not decoded.get("decoded"):
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=decoded.get("error"))

    payload = decoded["payload"]
    payload_type = decoded["payload_type"]

    if payload_type == "upi":
        result = evaluate_upi(payload, scan_type="qr")
    elif payload_type == "url":
        result = evaluate_url(payload, scan_type="qr")
    else:
        result = evaluate_message(payload, channel="other", scan_type="qr")

    result.metadata["qr_decoded_payload"] = payload
    result.metadata["qr_payload_type"] = payload_type
    result.metadata["auto_execution_blocked"] = True
    return _persist_scan_if_opted_in(db, current_user, save_to_history, payload, result)


@router.post("/screenshot")
async def analyze_screenshot_endpoint(
    file: UploadFile = File(...),
    save_to_history: bool = Form(False),
    current_user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> dict:
    raw = await file.read()
    if len(raw) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, detail="Image exceeds 8 MB limit.")

    ocr = extract_text_from_screenshot(raw)
    if not ocr["ocr_available"]:
        return {
            "ocr_available": False,
            "extracted_text": "",
            "error": ocr["error"],
            "analysis": None,
        }

    text = ocr["extracted_text"]
    if not text or len(text.strip()) < 3:
        return {
            "ocr_available": True,
            "extracted_text": text,
            "error": "No readable text could be extracted from this screenshot.",
            "analysis": None,
        }

    analysis = evaluate_message(text, channel="other", scan_type="screenshot")
    analysis = _persist_scan_if_opted_in(db, current_user, save_to_history, text, analysis)
    return {
        "ocr_available": True,
        "extracted_text": text,
        "error": None,
        "analysis": analysis.model_dump(mode="json"),
    }

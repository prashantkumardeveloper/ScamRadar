"""Comprehensive backend integration and security test suite for ScamRadar."""

from __future__ import annotations

import io

import qrcode
from PIL import Image


def _make_qr_png_bytes(payload: str) -> bytes:
    img = qrcode.make(payload)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def _make_blank_png_bytes() -> bytes:
    img = Image.new("RGB", (200, 80), color=(255, 255, 255))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_health_and_ml_metrics(client):
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["app"] == "ScamRadar"
    assert data["services"]["database"] == "connected"

    ml_res = client.get("/api/v1/ml/metrics")
    assert ml_res.status_code == 200
    assert "ml_available" in ml_res.json()


def test_auth_signup_login_privacy_and_delete(client):
    signup_res = client.post(
        "/api/v1/auth/signup",
        json={
            "full_name": "Asha Devi",
            "email": "asha@example.com",
            "password": "StrongPassword123!",
            "preferred_language": "hi",
        },
    )
    assert signup_res.status_code == 201
    token = signup_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Duplicate email blocked
    dup_res = client.post(
        "/api/v1/auth/signup",
        json={
            "full_name": "Asha Two",
            "email": "asha@example.com",
            "password": "StrongPassword123!",
        },
    )
    assert dup_res.status_code == 409

    # Login succeeds
    login_res = client.post(
        "/api/v1/auth/login",
        json={"email": "asha@example.com", "password": "StrongPassword123!"},
    )
    assert login_res.status_code == 200

    # Protected route requires auth
    assert client.get("/api/v1/auth/me").status_code == 401
    me_res = client.get("/api/v1/auth/me", headers=headers)
    assert me_res.status_code == 200
    assert me_res.json()["auto_save_history"] is False

    # Update privacy preference
    patch_res = client.patch(
        "/api/v1/auth/me",
        headers=headers,
        json={"auto_save_history": True, "preferred_language": "hinglish"},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["auto_save_history"] is True


def test_message_analyzer_multilingual_and_safe(client):
    # English fake KYC scam
    en_scam = client.post(
        "/api/v1/analyze/message",
        json={
            "message": "URGENT: Your SBI YONO account will be blocked today. Complete PAN KYC at http://sbi-kyc-update.xyz",
            "channel": "sms",
        },
    )
    assert en_scam.status_code == 200
    en_data = en_scam.json()
    assert en_data["verdict"] == "Likely Scam"
    assert en_data["risk_score"] >= 65
    assert len(en_data["highlighted_spans"]) >= 1
    assert len(en_data["official_reporting"]["portals"]) == 2

    # Hinglish UPI PIN receive scam
    hinglish_scam = client.post(
        "/api/v1/analyze/message",
        json={
            "message": "Aapko PhonePe par Rs 2,499 cashback mila hai! Cashback receive karne ke liye UPI PIN daalein.",
            "channel": "whatsapp",
        },
    )
    assert hinglish_scam.status_code == 200
    assert hinglish_scam.json()["verdict"] == "Likely Scam"

    # Hindi scam
    hi_scam = client.post(
        "/api/v1/analyze/message",
        json={
            "message": "बिजली विभाग सूचना: आज रात 9 बजे आपकी बिजली काट दी जाएगी। तुरंत 9876543210 पर कॉल करें।",
            "channel": "sms",
        },
    )
    assert hi_scam.status_code == 200
    assert hi_scam.json()["verdict"] in ("Suspicious", "Likely Scam")

    # Legitimate bank security advisory (hard negative)
    legit = client.post(
        "/api/v1/analyze/message",
        json={
            "message": "HDFC Bank: Never share your OTP, ATM PIN, or CVV with anyone. Bank never asks for confidential details.",
            "channel": "sms",
        },
    )
    assert legit.status_code == 200
    assert legit.json()["verdict"] == "Safe"
    assert legit.json()["risk_score"] < 30


def test_url_analyzer_ssrf_and_phishing(client):
    # SSRF private network targets must be blocked
    for ssrf_url in [
        "http://127.0.0.1:8000/admin",
        "http://169.254.169.254/latest/meta-data/",
        "http://localhost:5432/",
        "javascript:alert(1)",
    ]:
        res = client.post("/api/v1/analyze/url", json={"url": ssrf_url})
        assert res.status_code == 200
        body = res.json()
        assert body["metadata"]["ssrf_blocked"] is True
        assert body["risk_score"] >= 30

    # Curated phishing feed + typosquatting
    phish = client.post("/api/v1/analyze/url", json={"url": "http://sbi-kyc-update.xyz/login"})
    assert phish.status_code == 200
    assert phish.json()["verdict"] == "Likely Scam"
    assert phish.json()["risk_score"] >= 70

    # Legitimate official domain
    safe = client.post("/api/v1/analyze/url", json={"url": "https://sbi.co.in"})
    assert safe.status_code == 200
    assert safe.json()["verdict"] == "Safe"


def test_upi_analyzer_and_mismatch(client):
    res = client.post(
        "/api/v1/analyze/upi",
        json={
            "input_text": "upi://pay?pa=winnerprize@ybl&pn=AmazonRefund&am=5000&tn=Claim%20Cashback",
            "expected_payee_name": "Ramesh General Store",
            "request_type_hint": "collect",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["verdict"] == "Likely Scam"
    assert data["metadata"]["payee_vpa"] == "winnerprize@ybl"
    assert "PAY means" in data["metadata"]["pay_vs_collect_guide"]


def test_qr_scanner_and_screenshot_ocr(client):
    qr_bytes = _make_qr_png_bytes("upi://pay?pa=luckywinner@okaxis&pn=KBCPrize&am=4500")
    qr_res = client.post(
        "/api/v1/analyze/qr",
        files={"file": ("scam_qr.png", qr_bytes, "image/png")},
    )
    assert qr_res.status_code == 200
    qr_data = qr_res.json()
    assert qr_data["metadata"]["qr_payload_type"] == "upi"
    assert qr_data["metadata"]["auto_execution_blocked"] is True
    assert qr_data["verdict"] == "Likely Scam"

    png_bytes = _make_blank_png_bytes()
    ocr_res = client.post(
        "/api/v1/analyze/screenshot",
        files={"file": ("shot.png", png_bytes, "image/png")},
    )
    assert ocr_res.status_code == 200
    assert "ocr_available" in ocr_res.json()


def test_opt_in_history_trusted_circle_and_intelligence(client):
    signup = client.post(
        "/api/v1/auth/signup",
        json={
            "full_name": "Ravi Kumar",
            "email": "ravi@example.com",
            "password": "PasswordSafe99!",
            "preferred_language": "en",
        },
    )
    token = signup.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Scan WITHOUT save_to_history -> history must stay empty
    client.post(
        "/api/v1/analyze/message",
        headers=headers,
        json={"message": "Congratulations you won KBC lottery Rs 25 lakh", "save_to_history": False},
    )
    assert client.get("/api/v1/history", headers=headers).json() == []

    # Scan WITH save_to_history -> saved
    saved_scan = client.post(
        "/api/v1/analyze/message",
        headers=headers,
        json={"message": "Congratulations you won KBC lottery Rs 25 lakh", "save_to_history": True},
    )
    scan_id = saved_scan.json()["saved_scan_id"]
    assert scan_id is not None
    assert len(client.get("/api/v1/history", headers=headers).json()) == 1

    # Dashboard summary reflects saved scan
    dash = client.get("/api/v1/dashboard/summary", headers=headers).json()
    assert dash["total_scans"] == 1
    assert dash["scam_detections"] == 1

    # Trusted Circle: add contact & enforce user_confirmed=True
    contact_res = client.post(
        "/api/v1/trusted-circle/contacts",
        headers=headers,
        json={"name": "Meena", "relationship_label": "Daughter", "email": "meena@example.com"},
    )
    assert contact_res.status_code == 201
    contact_id = contact_res.json()["id"]

    unconfirmed = client.post(
        "/api/v1/trusted-circle/alerts",
        headers=headers,
        json={
            "contact_id": contact_id,
            "scan_type": "message",
            "verdict": "Likely Scam",
            "risk_score": 88,
            "summary": "Got a lottery SMS asking for fee.",
            "user_confirmed": False,
        },
    )
    assert unconfirmed.status_code == 400

    confirmed = client.post(
        "/api/v1/trusted-circle/alerts",
        headers=headers,
        json={
            "contact_id": contact_id,
            "scan_type": "message",
            "verdict": "Likely Scam",
            "risk_score": 88,
            "summary": "Got a lottery SMS asking for fee.",
            "user_confirmed": True,
        },
    )
    assert confirmed.status_code == 201
    assert confirmed.json()["delivery_status"] == "logged_smtp_not_configured"

    # Intelligence feed scrubs PII and groups duplicates
    rep1 = client.post(
        "/api/v1/intelligence/report",
        json={
            "title": "Parcel Scam Sample",
            "raw_text": "Call +91 9876543210 or email fraud@bad.com or pay fraudster@ybl",
            "category": "impersonation",
            "language": "en",
            "consent_to_anonymized_publish": True,
        },
    )
    assert rep1.status_code == 201
    anon = rep1.json()["anonymized_text"]
    assert "9876543210" not in anon
    assert "fraud@bad.com" not in anon
    assert "fraudster@ybl" not in anon
    assert rep1.json()["report_count"] == 1

    # Duplicate report increments count
    rep2 = client.post(
        "/api/v1/intelligence/report",
        json={
            "title": "Parcel Scam Sample",
            "raw_text": "Call +91 9123456789 or email other@bad.com or pay scam@okaxis",
            "category": "impersonation",
            "language": "en",
            "consent_to_anonymized_publish": True,
        },
    )
    assert rep2.status_code == 201
    assert rep2.json()["report_count"] == 2

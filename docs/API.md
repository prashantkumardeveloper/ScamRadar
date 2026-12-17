# ScamRadar REST API Reference

Base Prefix: `/api/v1`

## Health & ML Transparency
- `GET /api/v1/health` — Returns database, Redis (graceful fallback), ML model, and server OCR availability.
- `GET /api/v1/ml/metrics` — Returns ML model metadata, dataset statistics, holdout evaluation metrics, and 5-fold cross-validation F1.

## Authentication
- `POST /api/v1/auth/signup` — Register a new user (`full_name`, `email`, `password`, `preferred_language`).
- `POST /api/v1/auth/login` — Authenticate and receive a JWT bearer token.
- `POST /api/v1/auth/logout` — Stateless logout acknowledgement.
- `GET /api/v1/auth/me` — Fetch authenticated user profile & privacy settings.
- `PATCH /api/v1/auth/me` — Update profile, language, or `auto_save_history` preference.
- `DELETE /api/v1/auth/me` — Permanently delete account and all saved scan history.

## Scam Analysis Endpoints
- `POST /api/v1/analyze/message` — Analyze SMS, WhatsApp, email, or payment messages (English, Hindi, Hinglish).
- `POST /api/v1/analyze/url` — SSRF-protected URL security inspection (typosquatting, shorteners, RDAP, TLS, redirects, phishing feed).
- `POST /api/v1/analyze/upi` — Parse `upi://pay` URIs or UPI instructions, check Pay vs Collect traps & payee mismatches.
- `POST /api/v1/analyze/qr` — Multipart image upload; decodes QR payload and runs URL/UPI/message risk checks without executing payloads.
- `POST /api/v1/analyze/screenshot` — Multipart image upload; runs Tesseract OCR on server when available and analyzes extracted text.

## History, Trusted Circle & Scam Intelligence
- `GET /api/v1/dashboard/summary` — User analytics summary (authenticated).
- `GET /api/v1/history`, `POST /api/v1/history`, `PATCH /api/v1/history/{id}`, `DELETE /api/v1/history/{id}`, `DELETE /api/v1/history` — Opt-in scan history & saved reports.
- `GET /api/v1/trusted-circle/contacts`, `POST /api/v1/trusted-circle/contacts`, `DELETE /api/v1/trusted-circle/contacts/{id}` — Manage trusted contacts.
- `GET /api/v1/trusted-circle/alerts`, `POST /api/v1/trusted-circle/alerts` — Send second-opinion alert (requires `user_confirmed: true`).
- `GET /api/v1/intelligence` — Search and filter anonymized scam templates & category statistics.
- `POST /api/v1/intelligence/report` — Submit anonymized community scam template (scrubs PII and groups duplicates).

<div align="center">

![ScamRadar Banner](docs/images/banner.png)

# ScamRadar
### **Detect Scams Before They Detect You.**

AI-powered multilingual scam detection platform for suspicious SMS messages, WhatsApp forwards, phishing URLs, UPI payment requests, QR codes, and screenshots.

[![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Python-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Scikit-Learn](https://img.shields.io/badge/Scikit--Learn-TF--IDF_%2B_LogReg-F7931E?style=for-the-badge&logo=scikitlearn&logoColor=white)](https://scikit-learn.org/)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)

</div>

---

## Overview

**ScamRadar** empowers senior citizens, students, first-time digital payment users, small business owners, and families to verify suspicious digital communications **before** clicking links, sharing OTPs, or authorizing payments.

Every scan returns a transparent **0–100 Risk Score**, a clear verdict (**Safe**, **Suspicious**, or **Likely Scam**), highlighted warning phrases, plain-language explanations, safety recommendations, analysis limitations, and official cybercrime reporting guidance.

---

## Problem Statement

Digital payment adoption and messaging platforms have triggered a surge in social-engineering fraud—including fake KYC suspension SMS alerts, UPI "enter PIN to receive cashback/refund" collect traps, brand-impersonating phishing domains, malicious QR codes, and multilingual Hindi/Hinglish coercion scripts. Existing blockers often give opaque warnings or no explanation, leaving everyday users unsure why something is risky.

## Proposed Solution

ScamRadar combines an explainable **multilingual TF-IDF + Logistic Regression classifier** with deterministic pattern detection, **SSRF-hardened URL inspection**, **UPI URI & Pay-vs-Collect analysis**, **QR payload pre-inspection**, **screenshot OCR**, an optional **Trusted Circle** second-opinion workflow, and an anonymized **Scam Intelligence** hub.

---

## Key Features

- **Smart Message Analyzer**: Screens SMS, WhatsApp, email, and payment alerts in **English, Hindi (हिन्दी), and Hinglish**. Highlights suspicious phrases inline and explains why they are risky.
- **SSRF-Protected URL Security Analyzer**: Blocks private/loopback/link-local/reserved IPs and unsafe schemes (`javascript:`, `file:`) before any outbound call. Inspects typosquatting against Indian banking/payment/government brands, suspicious TLDs, URL shorteners, RDAP domain age, TLS certificates, safe redirect chains, and curated phishing feeds.
- **UPI Payment Request Checker**: Parses `upi://pay?...` URIs and raw VPAs, detects Pay vs Collect deception, flags mismatches against an expected payee name, and warns users that entering a UPI PIN **always sends money**.
- **QR Code Scanner**: Decodes uploaded QR images (both client-side preview via `jsQR` and server-side via OpenCV) and routes URLs or UPI URIs through the risk engine **without ever auto-opening links or initiating payments**.
- **Screenshot Analyzer (OCR)**: Extracts text from uploaded message screenshots using Tesseract OCR (server-side `pytesseract` with seamless in-browser `tesseract.js` fallback) and runs full scam analysis.
- **Trusted Circle**: Add trusted contacts and request a second opinion. Alerts are sent **only after explicit user confirmation** (SMTP adapter with graceful local audit logging when SMTP is unconfigured).
- **Scam Intelligence Dashboard**: Aggregated category trends, top warning signals, search/language/category filters, duplicate-grouped templates, and automatic PII scrubbing (`[REDACTED_PHONE]`, `[REDACTED_EMAIL]`, `[REDACTED_UPI_ID]`).
- **Official Reporting Assistance**: Generates a one-click copyable incident summary with direct links to India's **[Sanchar Saathi Chakshu](https://sancharsaathi.gov.in/sfc/)** and **[National Cyber Crime Reporting Portal](https://cybercrime.gov.in/)** (Helpline **1930**), clearly distinguishing ScamRadar screening from official verification.
- **User Dashboard & Privacy Controls**: Recharts analytics, opt-in scan history (disabled by default), saved reports, JSON export, and one-click history/account deletion.

---

## System Architecture

![ScamRadar Architecture](docs/images/architecture.png)

```mermaid
flowchart LR
    User["User (Web / Mobile)"] --> NextJS["Next.js 15 App Router UI\n(Tailwind, Recharts, jsQR, Tesseract.js)"]
    NextJS -->|REST JSON / Multipart| FastAPI["FastAPI Backend Gateway\n(JWT Auth, Pydantic Validation)"]

    FastAPI --> RiskEngine["Explainable Risk Scoring Engine"]
    RiskEngine --> ML["TF-IDF + Logistic Regression\n(EN / HI / Hinglish)"]
    RiskEngine --> Patterns["Multilingual Phrase & Span Detector"]
    RiskEngine --> URLGuard["SSRF-Safe URL Analyzer\n(DNS/IP Guard, RDAP, TLS, Feeds)"]
    RiskEngine --> UPIChecker["UPI URI & Pay/Collect Analyzer"]
    FastAPI --> Media["OpenCV QR Decoder & Tesseract OCR"]

    FastAPI --> DB[("PostgreSQL + SQLAlchemy\nAlembic Migrations")]
    FastAPI -.->|Optional Cache| Redis[("Redis Cache\nGraceful Fallback")]
    FastAPI -.->|User-Confirmed Only| SMTP["SMTP Trusted Circle Alerts"]
```

---

## Application Workflow

1. **Input Submission**: User pastes a suspicious message/URL/UPI link or uploads a QR code / screenshot.
2. **Pre-Processing & Safety Guards**: Text is normalized; URLs pass strict scheme, DNS, and private-IP SSRF validation; QR/screenshots are decoded safely without executing payloads.
3. **Multi-Signal Scoring**: ML probability, rule weights, URL indicators, and UPI/QR indicators are blended into an explainable **0–100 score** (`Safe` < 30, `Suspicious` 30–64, `Likely Scam` ≥ 65).
4. **Actionable Output**: User receives highlighted spans, plain-language reasons, safety recommendations, analysis limitations, optional Trusted Circle alert, and official reporting templates.

---

## AI/ML Implementation

- **Dataset**: `ml/data/scam_dataset.csv` — **170** deduplicated labelled examples (**90** scam, **80** legitimate, including hard-negative bank OTP advisories) across **English**, **Hindi**, and **Hinglish**.
- **Preprocessing (`ml/preprocess.py`)**: Unicode NFKC normalization preserving Devanagari (`\u0900-\u097F`), replacing URLs (`__url__`), UPI IDs (`__upi_id__`), phone numbers (`__phone__`), and currency amounts (`__amount__`) with structural tokens.
- **Model**: `FeatureUnion` of Word TF-IDF `(1, 2)` and Character `char_wb` TF-IDF `(3, 5)` + balanced `LogisticRegression`.
- **Actual Holdout Evaluation Metrics (`ml/artifacts/metrics.json`)**:
  - **Accuracy**: `0.8372` (83.72%)
  - **Precision**: `0.8333` (83.33%)
  - **Recall**: `0.8696` (86.96%)
  - **F1-Score**: `0.8511` (85.11%)
  - **ROC-AUC**: `0.9283`
  - **5-Fold Cross-Validation Mean F1**: `0.9183 ± 0.0377`
  - **Confusion Matrix (Holdout n=43)**: `TN=16, FP=4, FN=3, TP=20`
- **Honest Safeguards**: If model artifacts are missing, ScamRadar explicitly enters limited rule-based mode instead of inventing scores. A low score is never presented as proof that content is safe.

---

## Screenshots

### Landing Page
![ScamRadar Landing Page](docs/images/landing-page.png)

### Smart Message Analyzer (Highlighted Phrases & Explainable Signals)
![ScamRadar Message Analysis](docs/images/message-analysis.png)

### QR Code Scanner (Decoded Payload & UPI Risk Analysis)
![ScamRadar QR Scanner](docs/images/qr-scanner.png)

### User Security Dashboard
![ScamRadar User Dashboard](docs/images/dashboard.png)

---

## Project Folder Structure

```text
ScamRadar/
├── .github/workflows/ci.yml       # Automated CI (ML training, pytest, lint, typecheck, Next build)
├── backend/
│   ├── alembic/                   # Alembic database migrations (PostgreSQL & SQLite compatible)
│   ├── app/
│   │   ├── api/routes/            # REST endpoints (auth, analyze, history, trusted_circle, intelligence, dashboard, health)
│   │   ├── core/                  # Settings, bcrypt/JWT security, configurable scoring weights
│   │   ├── data/                  # Curated phishing feed JSON
│   │   ├── db/                    # SQLAlchemy models & session management
│   │   ├── schemas/               # Pydantic v2 request/response validation schemas
│   │   └── services/              # Risk engine, ML service, SSRF-safe URL analyzer, UPI, QR, OCR, cache, email
│   ├── tests/                     # Pytest integration & security test suite
│   ├── .env.example
│   └── requirements.txt
├── docker/
│   ├── backend.Dockerfile
│   └── frontend.Dockerfile
├── docs/
│   ├── images/                    # Banner, architecture diagram, and live app screenshots
│   ├── API.md                     # REST API reference
│   └── DEPLOYMENT.md              # Vercel + backend deployment checklist
├── frontend/
│   ├── src/
│   │   ├── app/                   # Next.js App Router pages (15 routes)
│   │   ├── components/            # Navbar, Footer, RiskResultPanel, UI primitives
│   │   ├── config/developer.ts    # Centralized developer branding & support configuration
│   │   ├── context/AuthContext.tsx
│   │   └── lib/                   # API client & helpers
│   ├── .env.example
│   └── package.json
├── ml/
│   ├── artifacts/                 # Saved model.joblib, vectorizer.joblib, metrics.json, metadata.json
│   ├── data/scam_dataset.csv      # Labelled English/Hindi/Hinglish dataset
│   ├── preprocess.py              # Shared multilingual text preprocessor
│   └── train.py                   # Training & evaluation script
├── .env.example
├── .gitignore
└── docker-compose.yml
```

---

## Local Setup & Startup

### 1. Environment Variables
Copy the example templates and update secrets before running in production:
```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```
> **Security Note**: Never commit `.env`, `.env.local`, API keys, JWT secrets, or database credentials.

### 2. ML Model Training (Optional — Pre-trained Artifacts Included)
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate | macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cd ..
python ml/train.py
```

### 3. Backend Startup (FastAPI + Alembic)
```bash
cd backend
# Run migrations against configured DATABASE_URL (PostgreSQL or SQLite dev)
alembic upgrade head
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```
API docs are available at `/docs` and health status at `/api/v1/health`.

### 4. Frontend Startup (Next.js)
```bash
cd frontend
npm install
npm run dev
```

### 5. Docker Compose (PostgreSQL + Redis + Backend + Frontend)
```bash
docker compose up --build
```

---

## Testing Instructions

### Backend Integration & Security Suite
```bash
cd backend
pytest -v
```
Covers authentication, multilingual English/Hindi/Hinglish message analysis, hard-negative safety advisories, SSRF private-network blocking, phishing feed matching, UPI mismatch detection, QR image decoding, screenshot OCR fallback, opt-in history privacy, Trusted Circle confirmation enforcement, and PII scrubbing.

### Frontend Verification
```bash
cd frontend
npm run typecheck
npm run lint
npm run build
```

---

## Documentation

- [REST API Reference](docs/API.md)
- [Vercel & Production Deployment Guide](docs/DEPLOYMENT.md)

---

## Security & Privacy Considerations

- **SSRF Protection**: Rejects non-HTTP(S) schemes, localhost, `.local`/`.internal`, and private/loopback/link-local/reserved IP addresses both before initial requests and across redirect hops (capped at 3 hops with 5s timeout).
- **Zero Auto-Execution**: QR codes and URLs are decoded and analyzed statically/safely—never opened or triggered automatically.
- **Opt-In History**: Scan history is disabled by default (`auto_save_history=False`) and stored only when explicitly requested by an authenticated user.
- **PII Redaction**: Community intelligence templates automatically scrub phone numbers, emails, UPI IDs, account/card digits, and URLs before persistence.
- **Password & Token Security**: Passwords are hashed with `bcrypt`; sessions use signed HS256 JWTs.

---

## Future Improvements

- Optional Sentence Transformers (`paraphrase-multilingual-MiniLM-L12-v2`) semantic similarity layer for zero-shot scam cluster matching.
- Live integration with verified bank/brand sender-ID registries and expanded multilingual regional datasets.
- Browser extension and WhatsApp/Telegram bot adapters using the same FastAPI scoring engine.

---

## Developer & Contact Support

- **Developer**: Prashant Kumar
- **Email**: [developer.prashant.kumar@gmail.com](mailto:developer.prashant.kumar@gmail.com)
- **Mobile**: [+91 8102985206](tel:+918102985206)

---

<div align="center">
  <sub>Designed &amp; Developed by Prashant Kumar</sub>
</div>

# ScamRadar Deployment & Vercel Readiness Guide

ScamRadar is structured with cleanly separated frontend (`frontend/`) and backend (`backend/` + `ml/`) services so it can be deployed without code changes.

## 1. Frontend Deployment (Vercel-Ready)

The Next.js App Router frontend in `frontend/` contains no hardcoded `localhost` URLs in application source code. All API calls read `process.env.NEXT_PUBLIC_API_URL`.

### Vercel Configuration
1. Import the GitHub repository in Vercel.
2. Set **Root Directory** to `frontend`.
3. Framework Preset: **Next.js** (build command `npm run build`).
4. Add Environment Variables in Vercel Project Settings:
   - `NEXT_PUBLIC_API_URL`: Your hosted FastAPI backend HTTPS URL (e.g., `https://api.yourdomain.com`)
   - `NEXT_PUBLIC_APP_NAME`: `ScamRadar`
   - `NEXT_PUBLIC_APP_TAGLINE`: `Detect Scams Before They Detect You.`

## 2. Backend & PostgreSQL Deployment

The FastAPI backend can be deployed to any container host (Docker, Railway, Render, Fly.io, AWS ECS, etc.) using `docker/backend.Dockerfile`.

### Required Backend Environment Variables
- `APP_ENV=production`
- `DATABASE_URL=postgresql+psycopg://<user>:<password>@<host>:5432/<dbname>`
- `JWT_SECRET_KEY=<32+ character cryptographically random secret>`
- `CORS_ORIGINS=https://your-vercel-domain.vercel.app`
- `REDIS_URL=<optional redis connection string>`
- `ENABLE_LIVE_URL_CHECKS=true`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL` (optional, for Trusted Circle emails)
- `GOOGLE_SAFE_BROWSING_API_KEY` (optional phishing intelligence adapter)

### Database Migrations
Run Alembic migrations before starting Uvicorn in production:
```bash
cd backend
alembic upgrade head
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

# Getting Started (Local Development)

This guide explains how to run APAS locally for development and evaluation.

---

## 1. Prerequisites

- **Python 3.11 / 3.12**
- **Node.js 20+** and `npm`
- **PostgreSQL 16** (or Docker + Docker Compose)
- **Expo CLI / Android Studio** (for mobile development; physical Android devices required for BLE testing)

---

## 2. Database & Backend Setup

### Option A: Docker Compose (Recommended for PostgreSQL + API)

1. Create `backend/.env` from the sanitized template:
   ```bash
   cp backend/.env.example backend/.env
   ```
2. Generate strong JWT secrets and update `backend/.env` (`POSTGRES_PASSWORD`, `DATABASE_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`):
   ```bash
   python backend/scripts/generate_secrets.py
   ```
   > `backend/app/core/config.py` rejects startup if `JWT_SECRET` or `JWT_REFRESH_SECRET` is under 32 characters or starts with `change_me`, or if `DATABASE_URL` contains `CHANGE_ME_PASSWORD`.
3. Start PostgreSQL and the FastAPI service:
   ```bash
   docker compose up -d --build
   ```
4. Apply Alembic migrations and seed an admin account:
   ```bash
   docker compose exec api alembic upgrade head
   docker compose exec api python -m app.scripts.seed_admin
   ```

### Option B: Local Python Virtual Environment

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate | macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your local PostgreSQL DATABASE_URL and generated JWT secrets
alembic upgrade head
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

When `ENVIRONMENT=development`, interactive API docs are available at `http://localhost:8000/docs`.

---

## 3. Admin Web Dashboard Setup (`admin-web/`)

```bash
cd admin-web
npm install
# Optional: set NEXT_PUBLIC_API_URL=http://localhost:8000 in admin-web/.env.local
npm run dev
```

Open `http://localhost:3000/login` in your browser.

---

## 4. Mobile Application Setup (`mobile/`)

```bash
cd mobile
npm install
```

Update `mobile/src/config/env.ts` to point `API_URL` to your local backend IP/URL if testing on a physical device, then start Expo:

```bash
npx expo start
```

> **BLE Note**: Standard Android/iOS emulators do not support full BLE advertising/scanning. Use physical Android devices with a development build (`npx expo run:android`) to test `ApasBleAdvertiserModule`.

# Backend Architecture

The APAS backend is an asynchronous Python REST API built with **FastAPI**, **SQLAlchemy 2.0 (async)**, **PostgreSQL 16 (asyncpg)**, and **Alembic**.

---

## 1. Entry Point & Lifespan (`backend/app/main.py`)

`backend/app/main.py` initializes logging (`setup_logging()`) and optional Sentry tracing (`sentry_sdk` with `FastApiIntegration` when `SENTRY_DSN` is set), then defines an async `lifespan` context manager:

1. **Production Safety Guard**: Exits (`sys.exit(1)`) if `settings.is_production` and `settings.DEBUG_ALLOW_DEVICE_MISMATCH` is `True`.
2. **Orphaned Session Reconciliation**: Calls `AttendanceService.reconcile_active_sessions(session)` to close any sessions still marked `is_active=True` whose `expires_at <= now`.
3. **Background Scheduler**: Starts `AsyncIOScheduler` via `setup_scheduler()` on startup and shuts it down cleanly on exit.
4. **Database Engine Disposal**: Calls `await engine.dispose()` on shutdown.

Interactive OpenAPI docs (`/docs` and `/redoc`) are enabled **only** when `ENVIRONMENT == "development"`.

---

## 2. Middleware & Exception Handling

Middleware is registered in `backend/app/main.py`:

| Order | Component | Source File | Responsibility |
|---|---|---|---|
| 1 | `CORSMiddleware` | `app/middleware/cors.py` | Applies `CORS_ALLOWED_ORIGINS` with `allow_credentials=True` |
| 2 | `SecurityMiddleware` | `app/security/request_security.py` | Enforces 10 MB `MAX_REQUEST_BODY_SIZE` (HTTP 413) and injects security headers (`X-Content-Type-Options`, `X-Frame-Options: DENY`, `X-XSS-Protection`, `Strict-Transport-Security`, `Content-Security-Policy`) |
| 3 | `RequestLoggingMiddleware` | `app/middleware/request_logging.py` | Logs HTTP method, path, status code, duration (ms), and client IP |
| 4 | Rate Limiter | `app/security/rate_limit_security.py` | Attaches `slowapi.Limiter(key_func=get_remote_address)` and handles `RateLimitExceeded` |

Custom domain errors inherit from `APASException` (`app/core/exceptions.py`) and return structured JSON:
```json
{
  "success": false,
  "message": "...",
  "error_code": "...",
  "details": {}
}
```

---

## 3. Router Hierarchy (`backend/app/api/router.py`)

All routers are mounted under `/api/v1`:

- `/health` (`app/api/health.py`) — Liveness & deep DB connectivity check (`SELECT 1`)
- `/auth` (`app/api/auth/routes.py`) — Student/Faculty/Admin login, refresh, logout, profile, password change/reset
- `/admin` (`app/api/admin/routes.py`, `app/api/admin/enrollment_routes.py`) — Full institutional governance
- `/attendance` (`app/api/attendance/routes.py`) — Session lifecycle, token retrieval, live monitoring, marking, history, exports
- `/analytics` (`app/api/analytics/routes.py`) — Institutional, department, faculty, student, subject, and classroom metrics
- `/early-warning` (`app/api/early_warning/routes.py`) — Risk alert retrieval and resolution
- `/export` (`app/api/export/routes.py`) — Faculty CSV exports
- `/reports` (`app/api/reports/routes.py`) — Date-range faculty and student JSON/PDF/CSV reports
- `/faculty` (`app/api/faculty/routes.py`) — Assigned subjects for logged-in faculty
- `/metadata` (`app/api/metadata/routes.py`) — Departments and classes lookup
- `/notifications` (`app/api/notifications/routes.py`) — User notification feed and read-state updates

---

## 4. Service Layer Organization (`backend/app/services/`)

| Domain | Modules | Responsibility |
|---|---|---|
| **Authentication & Security** | `auth/password_service.py`, `auth/token_service.py`, `auth/device_service.py`, `auth_service.py` | Credential verification, 5-attempt/15-min lockout, refresh rotation, `TokenBlocklist`, device binding |
| **Attendance Engine** | `attendance/session_service.py`, `attendance/validation_service.py`, `attendance/fraud_service.py`, `attendance/reporting_service.py`, `attendance/attendance_service.py` | 3-way academic session start, HMAC token validation, duplicate/device/enrollment checks, fraud logging, live & summary reports |
| **Analytics** | `analytics/institutional_analytics.py`, `faculty_analytics.py`, `student_analytics.py`, `risk_analytics.py`, `analytics_service.py` | Aggregated attendance percentages, 7-day/weekly/monthly trends, QR vs BLE breakdown |
| **Reporting & Exports** | `reports/report_builder.py`, `reports/report_filters.py`, `reports/pdf_exporter.py`, `reports/csv_exporter.py`, `export_service.py`, `report_service.py`, `advanced_export_service.py` | ReportLab PDF generation and CSV streaming exports |
| **Governance & Admin** | `admin_service.py`, `class_service.py`, `subject_service.py`, `governance_service.py` | Student/Faculty CRUD, CSV bulk import, academic rollover/promotion, `AuditLog` persistence |
| **Early Warning & Notifications** | `early_warning_service.py`, `notification_service.py` | 4-rule risk evaluation, SHA-256 daily notification deduplication, `NotificationQueue` |
| **Scheduler** | `scheduler/scheduler.py`, `scheduler/jobs.py` | Daily early-warning (06:00), hourly fraud digest, daily attendance threshold check (07:00), webhook alerting (`app/core/alerting.py`) |

---

## 5. Operational & Backup Utilities

- `backend/app/scripts/seed_admin.py` — Seeds initial admin account.
- `backend/app/scripts/seed_academic_structure.py` — Seeds academic structure.
- `backend/app/scripts/run_early_warning.py` — Manual trigger for early warning analysis.
- `backend/scripts/generate_secrets.py` — Generates 64-byte hex `JWT_SECRET` and `JWT_REFRESH_SECRET`.
- `scripts/backup.sh` & `scripts/restore.sh` — Docker-based PostgreSQL `pg_dump` / `psql` backup and restore scripts with 7-day/4-week/6-month retention and validation against `apas_db_validation`.

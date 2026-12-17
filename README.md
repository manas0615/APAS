# Anti-Proxy Attendance System (APAS)

**APAS** is a multi-application academic attendance and institutional governance platform built with **FastAPI**, **PostgreSQL**, **React Native (Expo)**, and **Next.js**. It is designed to mitigate proxy attendance using short-lived rotating HMAC-SHA256 tokens over Bluetooth Low Energy (BLE) and rolling QR codes, combined with hardware device binding, enrollment-aware authorization, fraud telemetry, and automated early-warning analytics.

> [!NOTE]
> APAS is an **advanced engineering prototype** developed for academic evaluation and portfolio showcase. It is not an independently audited production system. See [Known Limitations](docs/LIMITATIONS.md) and [Security Architecture](docs/SECURITY.md) for verified boundaries.

---

## Problem Statement & Solution

Traditional classroom attendance workflows (paper roll calls, static sign-in sheets, or static QR codes) are easily defeated by **proxy attendance**—sharing codes over messaging apps or logging in from a remote device.

APAS layers four runtime controls:
1. **Proximity via BLE & Rolling QR**: Faculty Android devices broadcast rotating 30-second HMAC-SHA256 session tokens over BLE (`0000FFFF-0000-1000-8000-00805F9B34FB`) or display rolling QR codes. Student devices filter BLE beacons by a `-75` dBm RSSI threshold.
2. **Hardware Device Binding**: Student accounts bind to a physical `device_uuid` (`DeviceRegistry`) on first login; mismatched or revoked devices are rejected.
3. **Academic & Enrollment Authorization**: Session creation validates 3-way faculty-subject-department alignment, and attendance submission verifies active `StudentEnrollment` records (including `REGULAR`, `ELECTIVE`, `OPEN_ELECTIVE`, `HONORS`, `MINOR`, `BACKLOG`, and `REPEATER`).
4. **Fraud Telemetry & Early Warning**: Failed attempts are logged to `fraud_logs`, and background scheduler jobs flag at-risk students (`DEFAULTER`, `CONSECUTIVE_ABSENCE`, `SHARP_DECLINE`, `CHRONIC_FRAUD`).

---

## System Architecture

```mermaid
flowchart TB
    subgraph Clients["Client Applications"]
        M_STU["Mobile App - Student<br/>(Expo / React Native)"]
        M_FAC["Mobile App - Faculty<br/>(Expo + Android BLE Advertiser)"]
        WEB["Admin Web Dashboard<br/>(Next.js 16 App Router)"]
    end

    subgraph Backend["Backend & Proxy"]
        NGINX["Nginx Reverse Proxy"]
        API["FastAPI Backend (/api/v1)<br/>Gunicorn + Uvicorn"]
        SCHED["APScheduler<br/>Early Warning & Fraud Jobs"]
    end

    subgraph Data["Persistence"]
        PG[("PostgreSQL 16<br/>17 Tables via SQLAlchemy Async")]
    end

    M_FAC -->|"BLE ServiceData (sid|tok)<br/>or Rolling QR JSON"| M_STU
    M_STU -->|"REST + Bearer JWT"| API
    M_FAC -->|"REST + Bearer JWT"| API
    WEB -->|"REST + Bearer JWT"| NGINX
    NGINX --> API
    API --> PG
    SCHED --> PG
```

---

## Technology Stack

| Component | Stack |
|---|---|
| **Backend (`backend/`)** | Python 3.12, FastAPI, SQLAlchemy 2.0 (Async), PostgreSQL 16 (`asyncpg`), Alembic, Pydantic v2, `slowapi`, `APScheduler`, ReportLab |
| **Mobile (`mobile/`)** | React Native 0.85.3, Expo SDK 56, TypeScript, Zustand, Axios, `expo-secure-store`, `react-native-ble-plx`, `expo-camera`, custom Kotlin BLE module (`apas-ble-advertiser`) |
| **Admin Web (`admin-web/`)** | Next.js 16.2.9 (App Router), React 19.2.4, Tailwind CSS v4, TanStack Query v5, Zustand v5, React Hook Form, Zod, Recharts |
| **Shared (`shared/`)** | TypeScript domain interfaces (`auth.ts`, `attendance.ts`, `analytics.ts`, `earlyWarning.ts`, `metadata.ts`) |
| **Infrastructure** | Docker, Docker Compose, Nginx, `pg_dump` / `psql` backup & restore scripts (`scripts/`) |

---

## Screenshots & Visual Showcase

Genuine screenshots captured from the local Admin Web interface are stored in [`docs/screenshots/`](docs/screenshots/README.md):

| Admin Login (`/login`) | Change Password (`/change-password`) |
|---|---|
| ![Admin Login](docs/screenshots/admin_login.png) | ![Admin Change Password](docs/screenshots/admin_change_password.png) |

> Authenticated `/admin/*` screens (requiring a live PostgreSQL + FastAPI backend) and Mobile screens (requiring an attached Android device/emulator and BLE hardware) are documented in [`docs/screenshots/README.md`](docs/screenshots/README.md).

---

## Attendance Verification Lifecycle

```mermaid
sequenceDiagram
    participant F as Faculty Mobile
    participant API as FastAPI Backend
    participant DB as PostgreSQL
    participant S as Student Mobile

    F->>API: POST /api/v1/attendance/sessions/start
    API->>DB: Verify 3-way academic auth & create session
    F->>API: POST /api/v1/attendance/sessions/{id}/broadcast/start
    F-->>S: BLE Advertisement (sid|tok) or Rolling QR
    S->>API: POST /api/v1/attendance/mark (token, method, device_uuid)
    API->>DB: Check session state, active device, HMAC token, duplicate, enrollment
    alt Validation Passes
        API->>DB: Insert AttendanceRecord (ON_TIME / LATE)
        API-->>S: 200 OK
    else Validation Fails
        API->>DB: Insert FraudLog + Security Alert
        API-->>S: 4xx / 409 Error
    end
```

---

## Security Mechanisms

- **JWT & Revocation**: `HS256` access (15 min) and single-use rotating refresh (7 day) tokens with `TokenBlocklist` (`jti`) and `token_version` invalidation on password change.
- **Brute-Force & Rate Limiting**: 5-attempt / 15-minute account lockout plus `slowapi` per-IP rate limits on login, refresh, reset, and attendance submission.
- **Device Binding**: 1-to-1 active `DeviceRegistry` binding for students, with admin revocation and restoration.
- **Production Safety Guard**: Backend refuses to start if `ENVIRONMENT=production` and `DEBUG_ALLOW_DEVICE_MISMATCH=true`.

---

## Application Overview

- **Backend API (`backend/app/`)**: Modular FastAPI routers under `/api/v1` covering auth, admin governance, attendance lifecycle, hierarchical analytics, early warnings, PDF/CSV reporting, notifications, and audit logging.
- **Mobile App (`mobile/src/`)**: Single Expo app with role-based stack navigation for Students (BLE/QR scanning, active sessions, history, analytics) and Faculty (session creation, Android BLE broadcasting, rolling QR, live monitoring, absent/fraud lists, PDF/CSV export).
- **Admin Dashboard (`admin-web/src/`)**: Next.js governance portal for managing students, faculty, subjects, classes, enrollments, devices, session audits, audit logs, and notifications.

---

## Documentation Index

Full technical documentation is organized in [`docs/`](docs/README.md):

- [Project Overview](docs/PROJECT_OVERVIEW.md) · [System Architecture](docs/SYSTEM_ARCHITECTURE.md) · [Getting Started](docs/GETTING_STARTED.md)
- [Backend Architecture](docs/BACKEND_ARCHITECTURE.md) · [Mobile Architecture](docs/MOBILE_ARCHITECTURE.md) · [Admin Dashboard](docs/ADMIN_DASHBOARD.md)
- [Database Design](docs/DATABASE_DESIGN.md) · [API Reference](docs/API_REFERENCE.md)
- [Attendance Validation](docs/ATTENDANCE_VALIDATION.md) · [BLE Protocol](docs/BLE_PROTOCOL.md) · [Device Security](docs/DEVICE_SECURITY.md)
- [Authentication & RBAC](docs/AUTHENTICATION_AND_RBAC.md) · [Fraud Detection](docs/FRAUD_DETECTION.md) · [Security & Threat Model](docs/SECURITY.md)
- [Analytics & Reporting](docs/ANALYTICS_AND_REPORTING.md) · [Early Warning System](docs/EARLY_WARNING_SYSTEM.md) · [Notifications](docs/NOTIFICATIONS.md)
- [Testing & Verification](docs/TESTING_AND_VERIFICATION.md) · [Known Limitations](docs/LIMITATIONS.md)
- [Security Hygiene Report](docs/reports/SECURITY_HYGIENE_REPORT.md) · [Repository Cleanup Report](docs/reports/REPOSITORY_CLEANUP_REPORT.md)

---

## Local Setup

Quick start with Docker Compose:

```bash
cp backend/.env.example backend/.env
python backend/scripts/generate_secrets.py   # Add generated secrets to backend/.env
docker compose up -d --build
docker compose exec api alembic upgrade head
docker compose exec api python -m app.scripts.seed_admin
```

Then start the Admin Dashboard (`cd admin-web && npm install && npm run dev`) or Mobile App (`cd mobile && npm install && npx expo start`). See [Getting Started](docs/GETTING_STARTED.md) for full details.

---

## Testing, Verification & Known Limitations

- **Verification**: Audited via standalone red-team scripts (`backend/scripts/redteam/`), academic validation scripts (`backend/scripts/verification_script.py`, `test_cross_attendance.py`), and `pg_dump` restore checks (`scripts/restore.sh`). No automated `pytest`, Jest, or Playwright test suite is currently present.
- **Key Limitations**: Geofencing/GPS validation is inactive in runtime validation; iOS native BLE advertising is an empty stub (Android only); `admin-web` stores JWTs in `localStorage` without silent refresh. See [Known Limitations](docs/LIMITATIONS.md).

---

## License

APAS's original source code and documentation are licensed under the [MIT License](LICENSE).

Third-party dependencies, bundled assets, and Expo template notices (including [`mobile/LICENSE`](mobile/LICENSE) and [`mobile/modules/apas-ble-advertiser/LICENSE`](mobile/modules/apas-ble-advertiser/LICENSE)) remain subject to their respective licenses and copyright holders.

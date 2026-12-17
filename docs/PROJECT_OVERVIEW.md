# Project Overview

## 1. Problem Statement

Conventional classroom attendance systems—paper roll calls, static sign-in sheets, and unauthenticated digital forms—are vulnerable to **proxy attendance** (one student marking attendance on behalf of an absent peer). Static QR codes can be photographed and shared over messaging apps, while simple username/password check-ins can be submitted remotely from anywhere.

## 2. The APAS Solution

The **Anti-Proxy Attendance System (APAS)** is a multi-application academic attendance and governance platform designed to raise the cost and difficulty of proxy attendance using layered verification:

1. **Short-Lived Rotating Cryptographic Tokens**: Attendance sessions generate HMAC-SHA256 tokens derived from `session_id` and 30-second time buckets (`backend/app/utils/attendance_token.py`), broadcast over Bluetooth Low Energy (BLE) or displayed as a rolling QR code.
2. **Physical Proximity via BLE**: Faculty Android devices advertise a custom BLE service UUID (`0000FFFF-0000-1000-8000-00805F9B34FB`) with a truncated session-and-token payload (`sid|tok`). Student devices scan nearby advertisements with RSSI smoothing and threshold filtering (`MIN_RSSI_THRESHOLD = -75` dBm).
3. **Hardware Device Binding**: Student accounts bind to a single physical device UUID (`DeviceRegistry`) on first login. Logins or attendance submissions from an unregistered or revoked device are rejected (unless `DEBUG_ALLOW_DEVICE_MISMATCH=true` in non-production environments).
4. **Academic & Enrollment Authorization**: Sessions validate 3-way faculty-subject-department authorization on creation, and student submissions verify active `StudentEnrollment` records (supporting `REGULAR`, `ELECTIVE`, `OPEN_ELECTIVE`, `HONORS`, `MINOR`, `BACKLOG`, and `REPEATER` enrollments).
5. **Fraud Logging, Analytics & Early Warning**: Rejected attempts are persisted to `fraud_logs`, institutional/faculty/student metrics are aggregated via PostgreSQL queries, and background scheduler jobs flag at-risk students in `early_warning_alerts`.

## 3. Core Components

| Component | Technology | Primary Users |
|---|---|---|
| **Backend API** (`backend/`) | FastAPI, SQLAlchemy 2.0 (Async), PostgreSQL 16, Alembic | All clients |
| **Mobile App** (`mobile/`) | React Native, Expo SDK 56, custom Android BLE module | Students & Faculty |
| **Admin Web Dashboard** (`admin-web/`) | Next.js 16 (App Router), React 19, Tailwind CSS v4, TanStack Query | University Administrators |
| **Shared Contracts** (`shared/types/`) | TypeScript interfaces | `admin-web` (partial) & reference for `mobile` |

## 4. Prototype & Validation Status

APAS is an **advanced academic/engineering prototype**, not an independently audited production system:

- **Implemented & Verified in Code**: Full FastAPI REST API, PostgreSQL schema with 17 tables and Alembic migrations, Android BLE advertising & scanning, rolling QR fallback, device registry/revocation, JWT auth with blocklist & refresh rotation, admin CRUD/bulk-import/enrollment management, PDF/CSV exports, and automated early-warning jobs.
- **Important Boundaries**:
  - **Geofencing / GPS**: Although GPS and polygon geofence columns remain in the database schema and migrations, active runtime GPS/geofence validation was removed from `MarkAttendanceRequest` and `ValidationService` prior to this documentation pass.
  - **iOS BLE Advertising**: The custom native BLE advertiser (`mobile/modules/apas-ble-advertiser/`) is implemented for Android (`ApasBleAdvertiserModule.kt`); the iOS Swift file (`ApasBleAdvertiserModule.swift`) is currently an empty stub.
  - **Automated Tests**: There is no `pytest` or Jest/Vitest test suite; verification relies on red-team and service-level scripts in `backend/scripts/`.

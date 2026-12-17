# APAS Documentation Index

Welcome to the technical documentation for the **Anti-Proxy Attendance System (APAS)**. Every document in this directory has been verified against the actual codebase across `backend/`, `mobile/`, `admin-web/`, and `shared/`.

---

## Core Documentation

| Document | Description |
|---|---|
| [Project Overview](PROJECT_OVERVIEW.md) | Problem statement, solution summary, capabilities, and project status |
| [System Architecture](SYSTEM_ARCHITECTURE.md) | Three-application topology, shared contracts, and workflow diagrams |
| [Getting Started](GETTING_STARTED.md) | Local development setup for PostgreSQL, FastAPI, Next.js, and Expo |

## Application & Database Architecture

| Document | Description |
|---|---|
| [Backend Architecture](BACKEND_ARCHITECTURE.md) | FastAPI entry point, middleware, routers, services, scheduler, and backups |
| [Mobile Architecture](MOBILE_ARCHITECTURE.md) | Expo/React Native navigation, BLE/QR modules, secure storage, and permissions |
| [Admin Dashboard](ADMIN_DASHBOARD.md) | Next.js App Router pages, Zustand/TanStack Query, and governance workflows |
| [Database Design](DATABASE_DESIGN.md) | SQLAlchemy ORM models, ER diagram, constraints, and Alembic migrations |
| [API Reference](API_REFERENCE.md) | Complete REST API endpoints under `/api/v1` with auth and role requirements |

## Security & Attendance Integrity

| Document | Description |
|---|---|
| [Attendance Validation](ATTENDANCE_VALIDATION.md) | End-to-end verification pipeline, sequence diagram, and validation rules |
| [BLE Protocol](BLE_PROTOCOL.md) | Custom Android BLE advertiser, payload encoding, RSSI smoothing, and arbitration |
| [Device Security](DEVICE_SECURITY.md) | Hardware UUID binding, revocation/restoration, and `DEBUG_ALLOW_DEVICE_MISMATCH` |
| [Authentication & RBAC](AUTHENTICATION_AND_RBAC.md) | JWT lifecycle, refresh rotation, `TokenBlocklist`, lockout, and role guards |
| [Fraud Detection](FRAUD_DETECTION.md) | `FraudLog` telemetry, rejection categories, and security alert notifications |
| [Security Architecture & Threat Model](SECURITY.md) | Defense-in-depth controls, threat model, and known security gaps |

## Analytics, Alerts & Operations

| Document | Description |
|---|---|
| [Analytics & Reporting](ANALYTICS_AND_REPORTING.md) | Institutional, department, faculty, student analytics, and PDF/CSV exports |
| [Early Warning System](EARLY_WARNING_SYSTEM.md) | Automated risk rules (`DEFAULTER`, `CONSECUTIVE_ABSENCE`, `SHARP_DECLINE`, `CHRONIC_FRAUD`) |
| [Notifications](NOTIFICATIONS.md) | Deduplicated in-app notifications and `NotificationQueue` |
| [Testing & Verification](TESTING_AND_VERIFICATION.md) | Red-team scripts, verification scripts, and current test coverage gaps |
| [Known Limitations](LIMITATIONS.md) | Verified technical limitations, incomplete features, and prototype boundaries |

## Audit & Cleanup Reports

| Report | Description |
|---|---|
| [Security Hygiene Report](reports/SECURITY_HYGIENE_REPORT.md) | Audit of committed secrets, untracked dumps, and rotation guidance |
| [Repository Cleanup Report](reports/REPOSITORY_CLEANUP_REPORT.md) | Inventory of removed artifacts, preserved files, and relocated reports |
| [Historical Site Audit (2026-06-25)](reports/HISTORICAL_SITE_AUDIT_2026-06-25.md) | Historical admin-web UI/accessibility/security audit |
| [Phase 11C & Refactoring Reports](reports/) | Historical engineering phase reports (`phase11c*.md`, `refactoring_report.md`) |
| [Legacy Design Specifications](legacy/README.md) | Archived pre-refactor planning and design docs preserved for historical context |

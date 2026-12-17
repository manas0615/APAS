# System Architecture

APAS uses a **three-application client-server architecture** backed by a single FastAPI REST API and PostgreSQL 16 database.

## 1. High-Level Component Topology

```mermaid
flowchart TB
    subgraph Clients["Client Applications"]
        M_STU["Mobile App - Student<br/>(Expo / React Native)"]
        M_FAC["Mobile App - Faculty<br/>(Expo / React Native + BLE Advertiser)"]
        WEB["Admin Web Dashboard<br/>(Next.js 16 App Router)"]
    end

    subgraph Shared["Shared Contracts"]
        TYPES["shared/types/*.ts<br/>(Partial admin-web import)"]
    end

    subgraph Infra["Reverse Proxy & Backend"]
        NGINX["Nginx Reverse Proxy<br/>(Production Compose)"]
        API["FastAPI Backend (/api/v1)<br/>Gunicorn + Uvicorn Workers"]
        SCHED["APScheduler (In-Memory)<br/>Early Warning & Fraud Jobs"]
    end

    subgraph Data["Persistence"]
        PG[("PostgreSQL 16<br/>17 Tables via SQLAlchemy Async")]
    end

    M_FAC -->|"BLE Service UUID + Token<br/>or Rolling QR JSON"| M_STU
    M_STU -->|"HTTPS / REST + Bearer JWT"| API
    M_FAC -->|"HTTPS / REST + Bearer JWT"| API
    WEB -->|"HTTPS / REST + Bearer JWT"| NGINX
    NGINX --> API
    API --> PG
    SCHED --> PG
    TYPES -.->|"TypeScript @shared/*"| WEB
```

## 2. Application Responsibilities

### FastAPI Backend (`backend/`)
- Exposes all REST endpoints under `/api/v1` (`backend/app/main.py`, `backend/app/api/router.py`).
- Enforces JWT authentication (`HS256`), refresh token rotation, `TokenBlocklist` revocation, `token_version` invalidation, SlowAPI rate limiting, and RBAC (`STUDENT`, `FACULTY`, `ADMIN`).
- Executes the attendance validation pipeline, fraud logging, analytics aggregations, PDF/CSV report generation, and background `AsyncIOScheduler` jobs.

### Mobile Application (`mobile/`)
- Single Expo SDK 56 / React Native 0.85.3 codebase serving both **Student** and **Faculty** roles via conditional native-stack navigation (`mobile/src/navigation/RootNavigator.tsx`).
- **Faculty**: Creates sessions with 3-way academic metadata selection, broadcasts rotating BLE tokens via the custom Android native module (`mobile/modules/apas-ble-advertiser`), displays rolling QR codes, monitors live attendance, and exports PDF/CSV reports.
- **Student**: Authenticates with hardware-bound `device_uuid`, scans BLE advertisements (`react-native-ble-plx`) or QR codes (`expo-camera`), submits attendance, and views history/analytics.
- Stores JWTs and `device_uuid` in `expo-secure-store` (role-isolated keys).

### Administrative Web Dashboard (`admin-web/`)
- Next.js 16 App Router + React 19 + Tailwind CSS v4 + TanStack Query + Zustand application for **Admin** users.
- Manages students, faculty, faculty-subject assignments, classes, academic year rollovers, subjects, global enrollments, device revocations/restorations, session audits, audit logs, and notifications.
- Stores `accessToken` and `refreshToken` in browser `localStorage` (`apas-auth-storage`) via Zustand `persist`.

### Shared Types (`shared/types/`)
- Contains TypeScript interfaces (`auth.ts`, `attendance.ts`, `analytics.ts`, `earlyWarning.ts`, `metadata.ts`).
- `admin-web/tsconfig.json` maps `@shared/*` to `../shared/*`, though only `authStore.ts`, `authService.ts`, and `analyticsService.ts` currently import from it; other services define local interfaces.
- `mobile/src/types/` maintains independent local copies of these five files with minor type drift (e.g., `roll_number?` on student attendance rows).
- `backend/app/schemas/` defines independent Pydantic v2 schemas.

## 3. Role-Based Workflow Separation

```mermaid
flowchart LR
    subgraph Faculty["Faculty Workflow (Mobile)"]
        F1["Start Session<br/>(Dept, Class, Subject)"] --> F2["Broadcast BLE Token<br/>or Display Rolling QR"]
        F2 --> F3["Monitor Live Attendance"]
        F3 --> F4["End Session & Export PDF/CSV"]
    end

    subgraph Student["Student Workflow (Mobile)"]
        S1["Login + Hardware<br/>Device Binding"] --> S2["Scan BLE / QR Token"]
        S2 --> S3["Submit Attendance<br/>(POST /attendance/mark)"]
        S3 --> S4["View History & Analytics"]
    end

    subgraph Admin["Admin Workflow (Web)"]
        A1["Manage Users, Classes,<br/>Subjects & Enrollments"]
        A2["Revoke / Restore<br/>Student Devices"]
        A3["Audit Sessions, Logs,<br/>Early Warnings & Alerts"]
    end
```

# Known Limitations

This document records verified technical limitations and incomplete areas observed directly in the APAS codebase.

1. **Geofencing / GPS Validation Inactive**: Database models and Alembic migrations retain GPS and polygon geofence columns, but `MarkAttendanceRequest` accepts no coordinates and `ValidationService.validate_attendance` performs no location or geofence checks.
2. **iOS BLE Advertising Not Implemented**: `mobile/modules/apas-ble-advertiser/ios/ApasBleAdvertiserModule.swift` is an empty stub. Faculty BLE broadcasting works on **Android only**; iOS faculty devices must use Rolling QR.
3. **Admin Web `localStorage` Auth & Client-Only Route Guard**: `admin-web` stores JWTs in `localStorage` (`apas-auth-storage`) rather than `HttpOnly` cookies, does not perform silent token refresh, and `src/middleware.ts` passes `/admin/*` requests through to client-side `AuthGuard.tsx`.
4. **Hidden Admin Routes & Minor UI Wiring Gaps**:
   - `/admin/early-warning`, `/admin/analytics`, and `/admin/reports` are implemented in `admin-web/src/app/admin/` but commented out in `Sidebar.tsx`.
   - `admin-web/src/app/admin/reports/page.tsx` reads `localStorage.getItem('token')` instead of `apiClient` (`apas-auth-storage`).
   - `admin-web/src/app/admin/early-warning/page.tsx` links to `/admin/students/${student_id}` (no `[id]` route exists) and passes a zero UUID placeholder for `admin_id`.
   - `mobile` `SubjectAttendanceScreen.tsx` is a placeholder stub ("Coming Soon"), and `FacultyDashboard.tsx` / `StudentDashboard.tsx` contain some static quick-insight/fallback display values.
5. **Password Reset Email Delivery**: `POST /api/v1/auth/forgot-password` generates and logs a reset JWT but does not send an email.
6. **In-Memory Scheduler**: `AsyncIOScheduler` runs in-memory without a persistent job store; in multi-worker Gunicorn deployments (`--workers 5`), each worker process initializes its own scheduler instance.
7. **Legacy Duplicate POST Export Routes**: `POST /api/v1/attendance/sessions/{id}/export/pdf` and `/csv` call `ExportService` methods with 1 argument instead of the required 4 arguments (the `GET` export routes work properly).
8. **Type Duplication**: `mobile/src/types/` duplicates `shared/types/` with minor drift instead of importing from `shared/`.
9. **No Automated Test Suite**: No `pytest`, Jest, or Playwright/Cypress suite exists.

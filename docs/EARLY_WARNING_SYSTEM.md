# Early Warning System

The Early Warning System (`backend/app/services/early_warning_service.py`) identifies at-risk students and persists alerts in `early_warning_alerts`.

---

## 1. Risk Rules (`EarlyWarningService.run_daily_analysis`)

Evaluated across active students assigned to a `class_id`:

| `alert_type` | Condition | Severity |
|---|---|---|
| `DEFAULTER` | Overall attendance `<50%` / `<60%` / `<75%` | `CRITICAL` / `MEDIUM` / `LOW` |
| `CONSECUTIVE_ABSENCE` | Missed last `5` sessions / last `3` sessions | `CRITICAL` / `MEDIUM` |
| `SHARP_DECLINE` | `>=20%` attendance drop comparing baseline (90–30 days ago) vs recent (last 30 days) | `HIGH` |
| `CHRONIC_FRAUD` | `>=3` `FraudLog` entries in the last 30 days | `CRITICAL` |

Alerts are upserted while active and automatically marked `is_resolved=True` when the student no longer triggers the rule.

---

## 2. Scheduled Execution (`backend/app/services/scheduler/jobs.py`)

- `daily_early_warning_job` runs daily at **06:00** via `AsyncIOScheduler`, executes `run_daily_analysis()`, and creates deduplicated `EARLY_WARNING` notifications for the first admin.
- `daily_attendance_threshold_job` runs daily at **07:00** for students with `>=5` class sessions, creating `WARNING` (`<75%`) or `CRITICAL` (`<50%`) notifications.

---

## 3. Management & Resolution

- **API**: `GET /api/v1/early-warning/alerts` (role-scoped), `POST /api/v1/early-warning/alerts/{id}/resolve` (`ADMIN`), `PUT /api/v1/early-warning/alerts/{id}/status` (`ADMIN` or `FACULTY` for assigned classes).
- **Mobile**: `EarlyWarningCenter.tsx` and `StudentRiskList.tsx` (Faculty stack).
- **Admin Web**: `/admin/early-warning` (implemented route, currently hidden from `Sidebar.tsx`).

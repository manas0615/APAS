# Fraud Detection & Audit Telemetry

APAS logs rejected attendance attempts to `fraud_logs` (`backend/app/models/fraud_log.py`) and administrative/security events to `audit_logs` (`backend/app/models/audit_log.py`).

---

## 1. Fraud Rejection Categories (`app/services/attendance/validation_service.py`)

| `fraud_type` | Trigger Condition |
|---|---|
| `DEVICE_MISMATCH` | Submitted `device_uuid` does not match the student's active `DeviceRegistry` record |
| `EXPIRED_TOKEN` | Submitted HMAC token does not match the current or previous 3 rotation buckets (~120s window) |
| `INVALID_METHOD` | Submitted `attendance_method` is not in `session.allowed_methods` |
| `DUPLICATE_ATTEMPT` | Student already has an `AttendanceRecord` for the session |

When `FraudService.log_fraud` (`app/services/attendance/fraud_service.py`) records an attempt:
1. Inserts a `FraudLog` row with `student_id`, `session_id`, `fraud_type`, `description`, `device_uuid`, `ip_address`, and `logged_at`.
2. Sends an in-app `"Security Alert"` `Notification` via `GovernanceService.send_notification`.

---

## 2. Automated Fraud Digest (`app/services/scheduler/jobs.py`)

The `hourly_fraud_digest_job` runs every hour at minute `0` and queries `fraud_logs` over the past 24 hours. Any student with **2 or more** fraud entries triggers a `CRITICAL` `FRAUD_ALERT` notification for the administrator. Additionally, `EarlyWarningService` flags students with **3 or more** fraud entries in 30 days as `CHRONIC_FRAUD` (`CRITICAL`).

---

## 3. Monitoring Interfaces

- **Faculty Mobile**: `FraudAttemptsScreen.tsx` and `SessionAnalyticsScreen.tsx` (`GET /api/v1/attendance/sessions/{id}/fraud-logs`), plus inclusion in session PDF/CSV exports.
- **Admin Web**: `/admin/sessions/[id]` Fraud Logs tab and `/admin/audit-logs` (`GET /api/v1/admin/audit-logs`).

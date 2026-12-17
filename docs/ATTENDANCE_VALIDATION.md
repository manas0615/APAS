# Attendance Validation Pipeline

This document describes the exact runtime attendance verification pipeline implemented in `backend/app/services/attendance/session_service.py`, `backend/app/services/attendance/validation_service.py`, `backend/app/services/attendance/attendance_service.py`, and `backend/app/utils/attendance_token.py`.

---

## 1. End-to-End Sequence Diagram

```mermaid
sequenceDiagram
    participant F as Faculty Mobile App
    participant API as FastAPI Backend
    participant DB as PostgreSQL
    participant S as Student Mobile App

    F->>API: POST /attendance/sessions/start
    API->>DB: Verify 3-way dept & FacultySubject auth
    API->>DB: Create AttendanceSession + initial HMAC token
    API-->>F: 200 OK (session_id)

    F->>API: POST /attendance/sessions/{id}/broadcast/start
    API->>DB: Set is_broadcasting = true

    loop Every 25s (BLE) or 30s (QR)
        F->>API: GET /attendance/sessions/{id}/token
        API-->>F: { token, expires_in }
        F-->>S: BLE Advertisement (sid|tok) or QR JSON
    end

    S->>API: POST /attendance/mark (session_id, token, method, device_uuid)
    API->>DB: 1. Check session exists, not locked, not expired
    API->>DB: 2. Check active DeviceRegistry matches device_uuid
    API->>API: 3. Validate HMAC-SHA256 token (tolerance_buckets=3)
    API->>API: 4. Check method in session.allowed_methods (BLE/QR)
    API->>DB: 5. Check duplicate AttendanceRecord
    API->>DB: 6. Verify active StudentEnrollment & dept rules
    alt Any check fails
        API->>DB: Persist FraudLog + Security Alert Notification
        API-->>S: 4xx Error (or 409 Conflict for duplicate)
    else All checks pass
        API->>DB: Insert AttendanceRecord (ON_TIME or LATE > 10m)
        API-->>S: 200 OK (Attendance Recorded)
    end
```

---

## 2. Step-by-Step Validation Rules (`ValidationService.validate_attendance`)

When a student submits `POST /api/v1/attendance/mark` (rate-limited to `3/minute` per IP):

1. **Session Existence & State**:
   - Rejects with `404` (`SessionNotFoundError`) if `session_id` does not exist.
   - Rejects with `403` (`SESSION_LOCKED`) if `session.is_locked` is `True`.
   - If `not session.is_active` or `now >= session.expires_at`, auto-closes the session (`SESSION_AUTO_CLOSED` audit log) and rejects with `SessionExpiredError`.
2. **Hardware Device Fingerprint**:
   - Queries `DeviceRegistry` for an active record (`is_active=True`) belonging to `student_id`.
   - If missing or `device_uuid != data.device_uuid`, logs `DEVICE_MISMATCH` to `fraud_logs` and raises `DeviceMismatchError` (unless `DEBUG_ALLOW_DEVICE_MISMATCH=True` in non-production).
3. **Rotating Cryptographic Token**:
   - Calls `validate_attendance_token(data.attendance_token, session.id, tolerance_buckets=3)`.
   - Compares against HMAC-SHA256(`JWT_SECRET`, `f"{session_id}:{bucket}"`) for the current 30-second bucket and up to 3 prior buckets (~120-second total acceptance window to tolerate clock/BLE latency).
   - Supports 8-character prefix matching for truncated BLE payloads via `hmac.compare_digest`.
   - On failure, logs `EXPIRED_TOKEN` and raises `AttendanceTokenExpiredError`.
4. **Allowed Method Check**:
   - Ensures `data.attendance_method.upper()` (`BLE` or `QR`) is listed in `session.allowed_methods` (default `"BLE,QR"`). Logs `INVALID_METHOD` on mismatch.
5. **Duplicate Prevention**:
   - Queries `AttendanceRecord` for `(session_id, student_id)`. If present, logs `DUPLICATE_ATTEMPT` and raises `DuplicateAttendanceError` (HTTP `409`).
   - Reinforced at the database level by `UniqueConstraint("session_id", "student_id")` (`uq_attendance_session_student`).
6. **Academic & Enrollment Authorization**:
   - Verifies the student exists and `is_active=True`.
   - Requires an active `StudentEnrollment` (`is_active=True`) for `(student_id, session.subject_id)`.
   - For `CORE` / `ELECTIVE` subjects with `REGULAR` / `ELECTIVE` enrollment types, enforces `student.department_id == session.department_id`. Cross-department enrollments (`BACKLOG`, `REPEATER`, `OPEN_ELECTIVE`, `HONORS`, `MINOR`) bypass the department match.
7. **Status Assignment**:
   - `AttendanceService.mark_attendance` assigns `status = 'LATE'` if `now > session.started_at + 10 minutes`, otherwise `'ON_TIME'`.

---

## 3. Security Properties & Limitations

- **Geofencing / GPS Not Active**: While legacy GPS and polygon columns remain in the database schema, `MarkAttendanceRequest` does not accept coordinates and `ValidationService` performs no GPS or geofence checks.
- **No Absolute Physical Identity Guarantee**: BLE proximity (`-75` dBm threshold), rotating 30s tokens (120s tolerance window), and device UUID binding significantly raise the barrier against remote proxy attendance, but cannot prevent a student from physically handing their unlocked phone to a peer in the classroom, nor can they prevent relay attacks within the 120-second token tolerance window.

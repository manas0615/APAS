# API Reference

All endpoints are mounted under `/api/v1` in `backend/app/api/router.py`. Protected endpoints require `Authorization: Bearer <access_token>` unless marked **Public**.

---

## 1. Health (`app/api/health.py`)

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/v1/health` | Public | Process liveness check |
| `GET` | `/api/v1/health/deep` | Public | Runs `SELECT 1` against PostgreSQL |

---

## 2. Authentication (`app/api/auth/routes.py`)

| Method | Path | Auth / Rate Limit | Description |
|---|---|---|---|
| `POST` | `/api/v1/auth/student/login` | Public (`5/min`) | PRN + password + `device_uuid` + `platform` login & device binding |
| `POST` | `/api/v1/auth/faculty/login` | Public (`5/min`) | `faculty_code` + password login |
| `POST` | `/api/v1/auth/admin/login` | Public (`5/min`) | `username` + password login |
| `POST` | `/api/v1/auth/refresh` | Public (`10/min`) | Single-use refresh token rotation |
| `POST` | `/api/v1/auth/logout` | Optional Bearer + `refresh_token` | Inserts access & refresh `jti` into `TokenBlocklist` |
| `GET` | `/api/v1/auth/me` | Any authenticated | Returns current user profile |
| `PUT` | `/api/v1/auth/me` | Any authenticated | Updates `email` / `phone_number` |
| `POST` | `/api/v1/auth/change-password` | Any authenticated | Verifies old password, updates hash, increments `token_version` |
| `POST` | `/api/v1/auth/forgot-password` | Public (`5/min`) | Generates `password_reset` JWT for student (logged, no email sent) |
| `POST` | `/api/v1/auth/reset-password` | Public (`5/min`) | Resets student password using `password_reset` JWT |

---

## 3. Attendance (`app/api/attendance/routes.py`)

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/v1/attendance/classes` | `FACULTY` | List classes |
| `POST` | `/api/v1/attendance/sessions/start` | `FACULTY` | Start session (enforces 3-way academic authorization) |
| `POST` | `/api/v1/attendance/sessions/end/{session_id}` | `FACULTY` | End session and clear `current_token` |
| `GET` | `/api/v1/attendance/sessions/{session_id}/token` | `FACULTY` | Fetch/rotate current HMAC attendance token |
| `POST` | `/api/v1/attendance/sessions/{session_id}/broadcast/start` | `FACULTY` | Set `is_broadcasting=True` |
| `POST` | `/api/v1/attendance/sessions/{session_id}/broadcast/stop` | `FACULTY` | Set `is_broadcasting=False` |
| `GET` | `/api/v1/attendance/sessions/{session_id}/live` | `FACULTY`, `ADMIN` | Live attendance counts and student list |
| `GET` | `/api/v1/attendance/sessions/{session_id}/report` | `FACULTY` | Operational session report |
| `GET` | `/api/v1/attendance/sessions/{session_id}/absent` | `FACULTY`, `ADMIN` | List absent students for session |
| `GET` | `/api/v1/attendance/sessions/{session_id}/fraud-logs` | `FACULTY`, `ADMIN` | List fraud attempts for session |
| `GET` | `/api/v1/attendance/sessions/{session_id}/export/pdf` | `FACULTY` | Download full session PDF report |
| `GET` | `/api/v1/attendance/sessions/{session_id}/export/csv` | `FACULTY` | Download full session CSV report |
| `GET` | `/api/v1/attendance/sessions/active` | Any authenticated | Active broadcasting sessions (enrollment-filtered for `STUDENT`) |
| `GET` | `/api/v1/attendance/sessions/history` | `FACULTY` | Paginated faculty session history |
| `GET` | `/api/v1/attendance/sessions/{session_id}` | `FACULTY` | Session report details |
| `GET` | `/api/v1/attendance/faculty/students/{student_id}/history` | `FACULTY` | Student attendance history scoped to faculty |
| `POST` | `/api/v1/attendance/mark` | `STUDENT` (`3/min`) | Submit attendance (`session_id`, `attendance_token`, `attendance_method`, `device_uuid`) |
| `GET` | `/api/v1/attendance/history` | `STUDENT` | Logged-in student's attendance history |

---

## 4. Admin & Governance (`app/api/admin/routes.py`, `enrollment_routes.py`)

All `/api/v1/admin/*` endpoints require `ADMIN` role (`require_admin`):

- **Students**: `POST /admin/students`, `GET /admin/students`, `PUT /admin/students/{student_id}`, `POST /admin/students/{student_id}/reset-password`, `POST /admin/students/bulk-reset`, `POST /admin/students/import` (CSV), `POST /admin/students/bulk-delete`
- **Faculty**: `POST /admin/faculty`, `GET /admin/faculty`, `PUT /admin/faculty/{faculty_id}`, `POST /admin/faculty/{faculty_id}/reset-password`, `POST /admin/faculty/bulk-reset`, `POST /admin/faculty/import` (CSV), `POST /admin/faculty/bulk-delete`
- **Faculty-Subjects**: `POST /admin/faculty/{faculty_id}/subjects`, `GET /admin/faculty/{faculty_id}/subjects`, `DELETE /admin/faculty/{faculty_id}/subjects/{subject_id}`
- **Classes & Rollover**: `POST /admin/classes`, `GET /admin/classes`, `GET /admin/classes/{class_id}`, `PUT /admin/classes/{class_id}`, `DELETE /admin/classes/{class_id}`, `POST /admin/classes/bulk-delete`, `GET /admin/classes/{class_id}/students`, `POST /admin/classes/promote`, `POST /admin/academic-years/rollover`
- **Subjects**: `POST /admin/subjects`, `GET /admin/subjects`, `PUT /admin/subjects/{subject_id}`, `DELETE /admin/subjects/{subject_id}`, `POST /admin/subjects/bulk-delete`
- **Enrollments**: `GET /admin/enrollment-buckets`, `POST /admin/enrollments/bulk-assign`, `DELETE /admin/enrollments/{enrollment_id}`, `POST /admin/enrollments/{enrollment_id}/activate`, `GET /admin/enrollments`
- **Devices**: `GET /admin/devices`, `DELETE /admin/devices/{device_id}` (revoke), `POST /admin/devices/{device_id}/restore`
- **Sessions & System**: `GET /admin/sessions/history`, `GET /admin/sessions/{session_id}`, `POST /admin/sessions/bulk-delete`, `POST /admin/users/{user_id}/force-reset-password`, `POST /admin/system/factory-reset`
- **Dashboard & Logs**: `GET /admin/dashboard/stats`, `GET /admin/audit-logs`, `GET /admin/notifications`

---

## 5. Analytics, Early Warning, Reports, Faculty, Metadata & Notifications

- **Analytics (`app/api/analytics/routes.py`)**:
  - `GET /api/v1/analytics/institutional` (`ADMIN`)
  - `GET /api/v1/analytics/department` (`ADMIN`)
  - `GET /api/v1/analytics/faculty/{faculty_id}` (`ADMIN`, `FACULTY` self)
  - `GET /api/v1/analytics/faculty/{faculty_id}/students` (`ADMIN`, `FACULTY` self)
  - `GET /api/v1/analytics/student/{student_id}` (`ADMIN`, `FACULTY` teaching scope, `STUDENT` self)
  - `GET /api/v1/analytics/subject` (`ADMIN`, `FACULTY`)
  - `GET /api/v1/analytics/classroom` (`ADMIN`, `FACULTY`)
- **Early Warning (`app/api/early_warning/routes.py`)**:
  - `GET /api/v1/early-warning/alerts` (role-scoped)
  - `POST /api/v1/early-warning/alerts/{alert_id}/resolve` (`ADMIN`)
  - `PUT /api/v1/early-warning/alerts/{alert_id}/status` (`ADMIN`, `FACULTY` for assigned classes)
- **Reports & Exports (`app/api/reports/routes.py`, `app/api/export/routes.py`)**:
  - `GET /api/v1/reports/faculty`, `.../export/pdf`, `.../export/csv` (`ADMIN`, `FACULTY`)
  - `GET /api/v1/reports/student`, `.../export/pdf`, `.../export/csv` (`STUDENT`)
  - `GET /api/v1/export/faculty/students/csv`, `GET /api/v1/export/faculty/sessions/{session_id}/csv` (`FACULTY`)
- **Faculty & Metadata (`app/api/faculty/routes.py`, `app/api/metadata/routes.py`)**:
  - `GET /api/v1/faculty/subjects` (`FACULTY`)
  - `GET /api/v1/metadata/departments`, `GET /api/v1/metadata/classes` (`ADMIN`, `FACULTY`)
- **Notifications (`app/api/notifications/routes.py`)**:
  - `GET /api/v1/notifications`, `GET /api/v1/notifications/unread_count`, `POST /api/v1/notifications/{notification_id}/read`, `POST /api/v1/notifications/read_all` (Any authenticated)

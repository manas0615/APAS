# Database Design

APAS uses **PostgreSQL 16** accessed asynchronously via **SQLAlchemy 2.0** (`asyncpg`) and managed with **Alembic** (`backend/migrations/`). All primary keys are UUIDv4 (`UUIDPrimaryKeyMixin` in `backend/app/models/base.py`).

---

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
    departments ||--o{ classes : "contains"
    departments ||--o{ faculty : "employs"
    departments ||--o{ students : "enrolls"
    departments ||--o{ subjects : "offers"
    classes ||--o{ students : "groups"
    faculty ||--o{ faculty_subjects : "assigned"
    subjects ||--o{ faculty_subjects : "taught_by"
    students ||--o{ student_enrollments : "enrolled_in"
    subjects ||--o{ student_enrollments : "has_enrollments"
    students ||--o{ device_registry : "binds"
    admins ||--o{ device_registry : "revokes_restores"
    faculty ||--o{ attendance_sessions : "conducts"
    subjects ||--o{ attendance_sessions : "for_subject"
    classes ||--o{ attendance_sessions : "for_class"
    departments ||--o{ attendance_sessions : "belongs_to"
    attendance_sessions ||--o{ attendance_records : "records"
    students ||--o{ attendance_records : "marks"
    attendance_sessions ||--o{ fraud_logs : "logs_session"
    students ||--o{ fraud_logs : "logs_student"
    students ||--o{ early_warning_alerts : "triggers"
    admins ||--o{ early_warning_alerts : "resolves"
    notifications ||--o{ notification_queue : "dispatches"
```

---

## 2. Core Tables & Constraints

| Table | Model File | Key Columns & Constraints |
|---|---|---|
| `admins` | `models/admin.py` | `id` (UUID PK), `username` (unique, indexed), `password_hash`, `role`, `is_superadmin`, `token_version`, `is_active`, `failed_login_attempts`, `locked_until`, `force_password_change` |
| `departments` | `models/department.py` | `id` (UUID PK), `name` (unique), `code` (unique) |
| `classes` | `models/class_.py` | `id` (UUID PK), `department_id` (FK), `semester`, `division`, `academic_year`. Unique: `uq_class_department_semester_division_year(department_id, semester, division, academic_year)` |
| `students` | `models/student.py` | `id` (UUID PK), `prn` (unique, indexed), `roll_number`, `full_name`, `email` (unique), `password_hash`, `department_id` (FK), `class_id` (FK), `semester` (`legacy_semester`), `phone_number`, `is_active`, `failed_login_attempts`, `locked_until`, `force_password_change`, `token_version` |
| `faculty` | `models/faculty.py` | `id` (UUID PK), `faculty_code` (unique, indexed), `full_name`, `email` (unique), `password_hash`, `department_id` (FK), `is_active`, `token_version`, `failed_login_attempts`, `locked_until`, `force_password_change` |
| `subjects` | `models/subject.py` | `id` (UUID PK), `subject_code` (unique, indexed), `subject_name`, `department_id` (FK), `semester`, `credits`, `subject_type` (`CORE`, `ELECTIVE`, `OPEN_ELECTIVE`, `HONORS`, `MINOR`), `is_active` |
| `faculty_subjects` | `models/faculty_subject.py` | `id` (UUID PK), `faculty_id` (FK CASCADE), `subject_id` (FK CASCADE), `assigned_at`. Unique: `uq_faculty_subject(faculty_id, subject_id)` |
| `student_enrollments` | `models/student_enrollment.py` | `id` (UUID PK), `student_id` (FK CASCADE), `subject_id` (FK CASCADE), `enrollment_type` (`REGULAR`, `ELECTIVE`, `OPEN_ELECTIVE`, `HONORS`, `MINOR`, `BACKLOG`, `REPEATER`), `academic_year`, `semester_at_enrollment`, `is_active`, `assigned_by`, `deactivated_by`. Unique: `uq_student_subject_enrollment(student_id, subject_id, academic_year, semester_at_enrollment)` |
| `classrooms` | `models/classroom.py` | `id` (UUID PK), `name` (unique, indexed), `center_latitude`, `center_longitude`, `radius_meters`, nullable polygon corners (`front_left_*`, `front_right_*`, `back_left_*`, `back_right_*`) |
| `attendance_sessions` | `models/attendance_session.py` | `id` (UUID PK), `faculty_id` (FK), `subject_id` (FK), `subject_name`, `class_id` (FK), `department_id` (FK), `classroom`, `semester`, `division`, `lecture_type`, `is_active`, `is_locked`, `is_broadcasting`, `started_at` (indexed), `expires_at`, `ended_at`, `current_token`, `token_generated_at`, `allowed_methods` (default `"BLE,QR"`), plus legacy geofence columns |
| `attendance_records` | `models/attendance_record.py` | `id` (UUID PK), `session_id` (FK CASCADE), `student_id` (FK CASCADE), `attendance_method`, `device_uuid`, `marked_at` (indexed), `status` (`ON_TIME`, `LATE`), `token_used`, plus legacy GPS columns. Unique: `uq_attendance_session_student(session_id, student_id)` |
| `device_registry` | `models/device.py` | `id` (UUID PK), `student_id` (FK CASCADE), `device_uuid`, `platform`, `app_version`, `is_active`, `registered_at`, `last_used_at`, `revoked_at`, `revoked_by` (FK), `restored_at`, `restored_by` (FK) |
| `fraud_logs` | `models/fraud_log.py` | `id` (UUID PK), `student_id` (FK SET NULL), `session_id` (FK SET NULL), `fraud_type` (indexed), `description`, `device_uuid`, `ip_address`, `logged_at` (indexed), plus legacy GPS telemetry columns |
| `audit_logs` | `models/audit_log.py` | `id` (UUID PK), `actor_id` (indexed), `actor_role`, `action_type` (indexed), `entity_type`, `entity_id`, `details` (JSON), `logged_at` (indexed) |
| `early_warning_alerts` | `models/early_warning.py` | `id` (UUID PK), `student_id` (FK CASCADE), `alert_type` (indexed), `severity`, `details` (JSONB), `is_resolved` (indexed), `resolved_at`, `resolved_by` (FK SET NULL) |
| `notifications` | `models/notification.py` | `id` (UUID PK), `user_id` (indexed), `title`, `message`, `notification_type`, `severity`, `read_at`, `expires_at`, `deduplication_hash` (unique), `created_at` (indexed) |
| `notification_queue` | `models/notification.py` | `id` (UUID PK), `notification_id` (FK CASCADE), `delivery_channel`, `status`, `attempts`, `error_message`, `created_at`, `processed_at` |
| `token_blocklist` | `models/token_blocklist.py` | `id` (UUID PK), `jti` (unique, indexed), `expires_at` (indexed), `created_at` |

---

## 3. Alembic Migration Chain

Migrations are stored in `backend/migrations/versions/` and converge at merge head `f4653eef79c1_merge_multiple_heads.py` (merging branches `213d47e22c1f` for `is_superadmin`/`token_version` and `f2b3c4d5e6f7` for `student_enrollments`). To apply all migrations to a fresh database:

```bash
cd backend
alembic upgrade head
```

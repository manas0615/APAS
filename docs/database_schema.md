# APAS — Database Schema Document

Version: 1.0  
Project Name: APAS (Anti-Proxy Attendance System)  
Document Type: Database Schema Design  
Database: PostgreSQL

---

# 1. Introduction

This document defines the complete PostgreSQL database architecture for APAS.

The database is designed to support:
- attendance validation
- BLE + QR attendance sessions
- fraud detection
- audit logging
- low-latency attendance queries
- scalable institutional deployment

The schema prioritizes:
- normalization
- security
- scalability
- auditability
- query performance

---

# 2. Database Design Principles

---

# 2.1 Normalized Structure

The database follows a normalized relational design to:
- reduce duplication
- improve consistency
- simplify updates

---

# 2.2 Immutable Attendance Logs

Attendance records should remain append-only.

Historical attendance must never be silently modified.

---

# 2.3 Auditability

Critical actions must remain traceable:
- attendance marking
- overrides
- fraud attempts
- session creation

---

# 2.4 Performance Optimization

Frequently queried fields must:
- be indexed
- support filtering
- support reporting

---

# 3. Core Database Entities

The system consists of the following core entities:

| Entity | Purpose |
|---|---|
| students | Student information |
| faculty | Faculty information |
| admins | Administrative users |
| departments | Academic departments |
| classes | Class/division structure |
| subjects | Subject information |
| subject_allocations | Faculty-subject mapping |
| attendance_sessions | Active lecture sessions |
| attendance_logs | Attendance records |
| attendance_overrides | Manual modifications |
| fraud_logs | Suspicious activity |
| device_registry | Registered devices |
| notifications | User notifications |

---

# 4. students Table

Stores student accounts.

---

## Table: students

| Column | Type | Constraints |
|---|---|---|
| id | UUID | PK |
| prn | VARCHAR(50) | UNIQUE, NOT NULL |
| full_name | VARCHAR(255) | NOT NULL |
| email | VARCHAR(255) | UNIQUE |
| password_hash | TEXT | NOT NULL |
| department_id | UUID | FK |
| class_id | UUID | FK |
| semester | INTEGER | NOT NULL |
| phone_number | VARCHAR(20) | NULLABLE |
| is_active | BOOLEAN | DEFAULT TRUE |
| created_at | TIMESTAMP | DEFAULT NOW() |
| updated_at | TIMESTAMP | DEFAULT NOW() |

---

## Indexes

```sql
CREATE INDEX idx_students_prn ON students(prn);
CREATE INDEX idx_students_class_id ON students(class_id);
```

---

# 5. faculty Table

Stores faculty accounts.

---

## Table: faculty

| Column | Type | Constraints |
|---|---|---|
| id | UUID | PK |
| faculty_code | VARCHAR(50) | UNIQUE |
| full_name | VARCHAR(255) | NOT NULL |
| email | VARCHAR(255) | UNIQUE |
| password_hash | TEXT | NOT NULL |
| department_id | UUID | FK |
| is_active | BOOLEAN | DEFAULT TRUE |
| created_at | TIMESTAMP | DEFAULT NOW() |

---

# 6. admins Table

Administrative users.

---

## Table: admins

| Column | Type | Constraints |
|---|---|---|
| id | UUID | PK |
| username | VARCHAR(100) | UNIQUE |
| password_hash | TEXT | NOT NULL |
| role | VARCHAR(50) | NOT NULL |
| created_at | TIMESTAMP | DEFAULT NOW() |

---

# 7. departments Table

Academic departments.

---

## Table: departments

| Column | Type | Constraints |
|---|---|---|
| id | UUID | PK |
| name | VARCHAR(255) | UNIQUE |
| code | VARCHAR(20) | UNIQUE |
| created_at | TIMESTAMP | DEFAULT NOW() |

---

# 8. classes Table

Class/division definitions.

---

## Table: classes

| Column | Type | Constraints |
|---|---|---|
| id | UUID | PK |
| department_id | UUID | FK |
| semester | INTEGER | NOT NULL |
| division | VARCHAR(10) | NOT NULL |
| academic_year | VARCHAR(20) | NOT NULL |
| created_at | TIMESTAMP | DEFAULT NOW() |

---

# 9. subjects Table

Subject information.

---

## Table: subjects

| Column | Type | Constraints |
|---|---|---|
| id | UUID | PK |
| subject_code | VARCHAR(50) | UNIQUE |
| subject_name | VARCHAR(255) | NOT NULL |
| semester | INTEGER | NOT NULL |
| department_id | UUID | FK |
| created_at | TIMESTAMP | DEFAULT NOW() |

---

# 10. subject_allocations Table

Maps faculty to subjects/classes.

---

## Table: subject_allocations

| Column | Type | Constraints |
|---|---|---|
| id | UUID | PK |
| faculty_id | UUID | FK |
| subject_id | UUID | FK |
| class_id | UUID | FK |
| created_at | TIMESTAMP | DEFAULT NOW() |

---

# 11. device_registry Table

Stores authorized student devices.

---

## Table: device_registry

| Column | Type | Constraints |
|---|---|---|
| id | UUID | PK |
| student_id | UUID | FK |
| device_uuid | VARCHAR(255) | NOT NULL |
| platform | VARCHAR(50) | NOT NULL |
| app_version | VARCHAR(50) | NULLABLE |
| is_active | BOOLEAN | DEFAULT TRUE |
| registered_at | TIMESTAMP | DEFAULT NOW() |
| last_used_at | TIMESTAMP | DEFAULT NOW() |

---

## Constraints

One active device per student.

---

## Recommended Constraint

```sql
CREATE UNIQUE INDEX unique_active_device
ON device_registry(student_id)
WHERE is_active = TRUE;
```

---

# 12. attendance_sessions Table

Represents active lecture attendance sessions.

---

## Table: attendance_sessions

| Column | Type | Constraints |
|---|---|---|
| id | UUID | PK |
| faculty_id | UUID | FK |
| subject_id | UUID | FK |
| class_id | UUID | FK |
| session_token | TEXT | NOT NULL |
| session_start | TIMESTAMP | NOT NULL |
| session_end | TIMESTAMP | NOT NULL |
| is_active | BOOLEAN | DEFAULT TRUE |
| created_at | TIMESTAMP | DEFAULT NOW() |

---

## Indexes

```sql
CREATE INDEX idx_sessions_active
ON attendance_sessions(is_active);

CREATE INDEX idx_sessions_subject
ON attendance_sessions(subject_id);
```

---

# 13. attendance_logs Table

Stores successful attendance entries.

---

## Table: attendance_logs

| Column | Type | Constraints |
|---|---|---|
| id | UUID | PK |
| student_id | UUID | FK |
| session_id | UUID | FK |
| attendance_method | VARCHAR(20) | NOT NULL |
| latitude | DECIMAL(10,7) | NOT NULL |
| longitude | DECIMAL(10,7) | NOT NULL |
| device_uuid | VARCHAR(255) | NOT NULL |
| marked_at | TIMESTAMP | DEFAULT NOW() |

---

## attendance_method Values

| Value | Meaning |
|---|---|
| BLE | BLE validation |
| QR | QR fallback |

---

## Duplicate Prevention Constraint

```sql
CREATE UNIQUE INDEX unique_attendance
ON attendance_logs(student_id, session_id);
```

---

# 14. attendance_overrides Table

Manual attendance modifications by faculty/admin.

---

## Table: attendance_overrides

| Column | Type | Constraints |
|---|---|---|
| id | UUID | PK |
| attendance_log_id | UUID | FK |
| modified_by | UUID | NOT NULL |
| reason | TEXT | NOT NULL |
| created_at | TIMESTAMP | DEFAULT NOW() |

---

# 15. fraud_logs Table

Stores suspicious activity.

---

## Table: fraud_logs

| Column | Type | Constraints |
|---|---|---|
| id | UUID | PK |
| student_id | UUID | FK |
| session_id | UUID | FK |
| fraud_type | VARCHAR(100) | NOT NULL |
| description | TEXT | NULLABLE |
| device_uuid | VARCHAR(255) | NULLABLE |
| latitude | DECIMAL(10,7) | NULLABLE |
| longitude | DECIMAL(10,7) | NULLABLE |
| ip_address | VARCHAR(100) | NULLABLE |
| created_at | TIMESTAMP | DEFAULT NOW() |

---

## fraud_type Examples

| Value | Meaning |
|---|---|
| DUPLICATE_ATTEMPT | Multiple submissions |
| EXPIRED_TOKEN | Old token |
| INVALID_GEOFENCE | Outside campus |
| DEVICE_MISMATCH | Unauthorized device |
| REPLAY_ATTACK | Token reuse |

---

# 16. notifications Table

Stores notifications.

---

## Table: notifications

| Column | Type | Constraints |
|---|---|---|
| id | UUID | PK |
| user_id | UUID | NOT NULL |
| user_role | VARCHAR(20) | NOT NULL |
| title | VARCHAR(255) | NOT NULL |
| body | TEXT | NOT NULL |
| is_read | BOOLEAN | DEFAULT FALSE |
| created_at | TIMESTAMP | DEFAULT NOW() |

---

# 17. audit_logs Table

Tracks important system actions.

---

## Table: audit_logs

| Column | Type | Constraints |
|---|---|---|
| id | UUID | PK |
| actor_id | UUID | NOT NULL |
| actor_role | VARCHAR(50) | NOT NULL |
| action_type | VARCHAR(100) | NOT NULL |
| entity_type | VARCHAR(100) | NOT NULL |
| entity_id | UUID | NULLABLE |
| metadata | JSONB | NULLABLE |
| created_at | TIMESTAMP | DEFAULT NOW() |

---

# 18. Suggested ENUM Types

---

## attendance_method_enum

```sql
CREATE TYPE attendance_method_enum AS ENUM (
    'BLE',
    'QR'
);
```

---

## fraud_type_enum

```sql
CREATE TYPE fraud_type_enum AS ENUM (
    'DUPLICATE_ATTEMPT',
    'EXPIRED_TOKEN',
    'INVALID_GEOFENCE',
    'DEVICE_MISMATCH',
    'REPLAY_ATTACK'
);
```

---

# 19. Relationships

---

# 19.1 Student Relationships

```text
students
   ↓
attendance_logs
   ↓
attendance_sessions
```

---

# 19.2 Faculty Relationships

```text
faculty
   ↓
attendance_sessions
```

---

# 19.3 Subject Relationships

```text
subjects
   ↓
attendance_sessions
```

---

# 20. Referential Integrity Rules

---

# 20.1 Delete Restrictions

Never hard-delete:
- attendance logs
- fraud logs
- audit logs

Use:
soft delete or inactive flags.

---

# 20.2 Cascading Rules

Recommended:
- CASCADE only for non-critical relationships
- RESTRICT for attendance history

---

# 21. Performance Optimization

---

# 21.1 Frequently Queried Fields

Index:
- session_id
- student_id
- subject_id
- created_at
- is_active

---

# 21.2 Attendance Queries

Most common queries:
- attendance percentage
- lecture attendance
- shortage reports
- fraud reports

Optimize accordingly.

---

# 22. Reporting Considerations

Reports include:
- subject-wise attendance
- class-wise attendance
- shortage detection
- faculty reports

---

# 23. Immutable Data Philosophy

Attendance logs must remain:
- append-only
- audit-friendly
- tamper-evident

Manual modifications must:
- create override logs
- preserve original record

---

# 24. Future Scalability

Future schema extensions may include:
- multi-college tenancy
- ERP integration
- classroom metadata
- timetable automation
- AI analytics

---

# 25. Future Multi-Tenant Design

Future SaaS migration may add:
- tenant_id
- institution table
- isolated schemas

NOT required for MVP.

---

# 26. Backup Strategy

Recommended:
- daily backups
- point-in-time recovery
- encrypted backups

---

# 27. Security Considerations

---

# 27.1 Sensitive Data

Sensitive fields:
- password_hash
- device_uuid
- JWT metadata

Must remain protected.

---

# 27.2 Data Exposure Prevention

Never expose:
- password hashes
- raw device fingerprints
- internal tokens

through APIs.

---

# 28. Recommended Migration Strategy

Use:
Alembic migrations.

Never modify production schema manually.

---

# 29. Recommended Naming Conventions

---

# Tables

snake_case plural:
- attendance_logs
- fraud_logs

---

# Columns

snake_case:
- created_at
- session_start

---

# Primary Keys

Always:
UUID

---

# 30. Final Database Philosophy

The APAS database is designed around:
- security
- auditability
- reliability
- scalability
- operational simplicity

The schema intentionally prioritizes:
- immutable attendance records
- fraud traceability
- low-latency validation
- clean relational design

while remaining lightweight enough for rapid MVP deployment and future SaaS scalability.
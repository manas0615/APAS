# APAS — Attendance Module Specification

Version: 1.0  
Project Name: APAS (Anti-Proxy Attendance System)  
Document Type: Attendance Engine Implementation  
Module Priority: MOST CRITICAL  
Primary Stack: FastAPI + PostgreSQL + React Native

---

# 1. Introduction

This document defines the complete attendance engine implementation for APAS.

The attendance module is the CORE of the entire system.

It is responsible for:
- attendance session creation
- rotating attendance tokens
- attendance validation
- duplicate prevention
- fraud prevention
- BLE + QR attendance handling
- geofence validation
- attendance persistence

This module determines whether APAS succeeds or fails.

---

# 2. Attendance Engine Philosophy

The APAS attendance engine follows these principles:

---

# 2.1 Backend Authority

Attendance validation ALWAYS occurs:
server-side.

Frontend is NEVER trusted.

---

# 2.2 Short-Lived Attendance Tokens

Attendance tokens must:
- rotate rapidly
- expire quickly
- become unusable after expiry

---

# 2.3 Anti-Proxy Architecture

Attendance validation uses:
- JWT identity
- device binding
- BLE proximity
- geofence validation
- duplicate prevention

---

# 2.4 Lightweight Classroom Flow

Attendance must complete within:
5 seconds or less.

---

# 2.5 Reliability Over Complexity

The system prioritizes:
- stable attendance marking
- practical deployment
- low-end compatibility

over advanced experimental systems.

---

# 3. Attendance System Overview

---

# 3.1 High-Level Attendance Flow

```text
Faculty Starts Session
        ↓
Backend Generates Session
        ↓
Rotating Token Created
        ↓
BLE + QR Broadcast Starts
        ↓
Student Receives Token
        ↓
Attendance Request Sent
        ↓
Validation Pipeline Executes
        ↓
Attendance Stored
```

---

# 4. Core Attendance Components

| Component | Responsibility |
|---|---|
| Attendance Session | Active lecture session |
| Token Engine | Rotating attendance tokens |
| Validation Pipeline | Security validation |
| Attendance Logger | Persistence |
| Fraud Logger | Suspicious activity tracking |

---

# 5. Backend Folder Structure

```text
backend/
│
├── app/
│   ├── api/
│   │   └── attendance/
│   │       ├── routes.py
│   │       ├── validators.py
│   │       └── dependencies.py
│   │
│   ├── services/
│   │   ├── attendance_service.py
│   │   ├── token_service.py
│   │   ├── validation_service.py
│   │   └── fraud_service.py
│   │
│   ├── models/
│   │   ├── attendance.py
│   │   ├── attendance_session.py
│   │   └── fraud_log.py
│   │
│   ├── schemas/
│   │   └── attendance.py
│   │
│   └── websocket/
│       └── attendance_ws.py
```

---

# 6. Database Tables

---

# 6.1 Attendance Sessions Table

Purpose:
track active attendance sessions.

Required fields:

| Field | Type |
|---|---|
| id | UUID |
| faculty_id | UUID |
| subject_id | UUID |
| class_id | UUID |
| session_start | Timestamp |
| session_end | Timestamp |
| is_active | Boolean |

---

# 6.2 Attendance Logs Table

Purpose:
store immutable attendance records.

Required fields:

| Field | Type |
|---|---|
| id | UUID |
| student_id | UUID |
| session_id | UUID |
| attendance_method | String |
| marked_at | Timestamp |
| latitude | Float |
| longitude | Float |

---

# 6.3 Fraud Logs Table

Purpose:
track suspicious attempts.

Required fields:

| Field | Type |
|---|---|
| id | UUID |
| student_id | UUID |
| fraud_type | String |
| metadata | JSON |
| created_at | Timestamp |

---

# 7. Attendance Session Lifecycle

---

# 7.1 Session Creation

Faculty initiates:
attendance session.

Backend:
- validates faculty
- validates subject assignment
- creates active session

---

# 7.2 Session Duration

Default:
15 minutes.

Configurable.

---

# 7.3 Session Closure

Session ends when:
- faculty manually closes
OR
- timeout expires

---

# 7.4 Session Expiry

Expired sessions:
cannot accept attendance.

---

# 8. Attendance Token System

---

# 8.1 Purpose

Tokens prevent:
- replay attacks
- screenshot abuse
- stale attendance reuse

---

# 8.2 Token Rotation

Tokens rotate every:
30 seconds.

---

# 8.3 Token Contents

Example payload:

```json
{
  "sid": "session_uuid",
  "exp": 1748250030,
  "nonce": "random_string"
}
```

---

# 8.4 Token Signing

Tokens must be:
cryptographically signed.

Recommended:
JWT signing.

---

# 8.5 Token Expiry

Expired tokens MUST:
fail validation immediately.

---

# 9. Attendance Validation Pipeline

---

# 9.1 Validation Order

```text
JWT Validation
      ↓
Student Validation
      ↓
Device Validation
      ↓
Session Validation
      ↓
Token Validation
      ↓
Token Expiry Validation
      ↓
Geofence Validation
      ↓
Duplicate Prevention
      ↓
Attendance Persistence
```

---

# 10. Attendance APIs

---

# 10.1 Start Attendance Session

```http
POST /attendance/session/start
```

Faculty only.

---

# 10.2 End Attendance Session

```http
POST /attendance/session/end
```

Faculty only.

---

# 10.3 Mark Attendance

```http
POST /attendance/mark
```

Student only.

---

## Request Example

```json
{
  "attendance_token": "signed_token",
  "attendance_method": "BLE",
  "latitude": 18.5204,
  "longitude": 73.8567,
  "device_uuid": "device-id"
}
```

---

# 10.4 Get Attendance History

```http
GET /attendance/history
```

---

# 10.5 Get Attendance Percentage

```http
GET /attendance/percentage
```

---

# 11. Duplicate Prevention

---

# 11.1 Purpose

Prevent:
multiple attendance submissions.

---

# 11.2 Duplicate Detection Rule

One student:
ONE attendance record per session.

---

# 11.3 Database Enforcement

Use:
unique constraint.

Example:

```text
(student_id, session_id)
```

---

# 11.4 Duplicate Handling

If duplicate detected:
reject request.

---

# 12. Geofence Validation

---

# 12.1 Purpose

Reduce remote attendance abuse.

---

# 12.2 Validation Method

Validate:
student coordinates against:
campus geofence.

---

# 12.3 MVP Geofence Model

Simple radius validation.

---

# 12.4 Rejection Flow

Outside campus:
attendance rejected.

---

# 13. BLE Attendance Handling

---

# 13.1 BLE Purpose

BLE provides:
proximity-aware token distribution.

---

# 13.2 BLE Attendance Flow

```text
Student BLE Scan
      ↓
Retrieve Token
      ↓
Submit Attendance
      ↓
Validation Pipeline
```

---

# 13.3 BLE Constraints

BLE alone does NOT validate attendance.

Server validation required.

---

# 14. QR Attendance Handling

---

# 14.1 QR Purpose

QR acts as:
BLE fallback mechanism.

---

# 14.2 QR Attendance Flow

```text
QR Scan
    ↓
Retrieve Token
    ↓
Submit Attendance
```

---

# 14.3 QR Constraints

QR tokens also:
rotate every 30 seconds.

---

# 15. Fraud Detection System

---

# 15.1 Fraud Types

Track:
- expired token attempts
- duplicate attendance
- invalid session attempts
- device mismatch
- replay attempts

---

# 15.2 Fraud Logging

Every suspicious event:
persisted permanently.

---

# 15.3 Fraud Severity

Potential future enhancement:
severity scoring.

NOT required for MVP.

---

# 16. Attendance Persistence

---

# 16.1 Immutable Attendance Records

Attendance logs should NEVER:
be silently modified.

---

# 16.2 Manual Overrides

Faculty overrides:
must generate audit logs.

---

# 16.3 Timestamp Authority

Server timestamps ONLY.

Never trust:
client timestamps.

---

# 17. Mobile Attendance Flow

---

# 17.1 Student Flow

```text
Open Attendance Screen
        ↓
BLE Scan Starts
        ↓
Token Retrieved
        ↓
Location Retrieved
        ↓
Attendance API Request
        ↓
Success Confirmation
```

---

# 17.2 Faculty Flow

```text
Create Session
      ↓
Broadcast Starts
      ↓
Live Count Updates
      ↓
End Session
```

---

# 18. WebSocket Realtime Updates

---

# 18.1 Purpose

Faculty receives:
live attendance counts.

---

# 18.2 WebSocket Endpoint

```text
/ws/session/{session_id}
```

---

# 18.3 Event Example

```json
{
  "event": "attendance_marked",
  "count": 48
}
```

---

# 19. Validation Rules

---

# 19.1 Required Validations

| Validation | Required |
|---|---|
| JWT validation | Yes |
| Session validation | Yes |
| Device validation | Yes |
| Token expiry | Yes |
| Geofence validation | Yes |
| Duplicate prevention | Yes |

---

# 20. Error Codes

| Code | Meaning |
|---|---|
| INVALID_TOKEN | Invalid token |
| TOKEN_EXPIRED | Expired token |
| DUPLICATE_ATTENDANCE | Already marked |
| INVALID_GEOFENCE | Outside campus |
| SESSION_EXPIRED | Session closed |
| DEVICE_MISMATCH | Unauthorized device |

---

# 21. Performance Targets

| Metric | Target |
|---|---|
| Attendance marking | < 5 sec |
| Validation latency | < 500 ms |
| Token rotation | 30 sec |
| BLE detection | < 5 sec |

---

# 22. Logging Strategy

---

# 22.1 Log Events

Log:
- attendance attempts
- duplicate attempts
- session creation
- session closure
- fraud attempts

---

# 22.2 Never Log

Never log:
- passwords
- JWT secrets

---

# 23. Required Backend Services

| Service | Purpose |
|---|---|
| AttendanceService | Core attendance logic |
| TokenService | Token rotation |
| ValidationService | Security validation |
| FraudService | Fraud tracking |

---

# 24. Recommended Backend Build Order

```text
Models
    ↓
Schemas
    ↓
Token Engine
    ↓
Validation Pipeline
    ↓
Attendance APIs
    ↓
WebSocket Updates
```

---

# 25. Required Testing

---

# 25.1 Core Tests

Test:
- duplicate attendance
- expired tokens
- invalid sessions
- replay attempts
- geofence failures

---

# 25.2 Classroom Simulation

Simulate:
- 50+ concurrent students
- BLE failures
- weak internet

---

# 26. MVP Constraints

The MVP intentionally avoids:
- AI fraud scoring
- facial recognition
- advanced indoor positioning
- continuous tracking

Reason:
maintain low-end reliability.

---

# 27. Future Enhancements

Potential future additions:
- analytics engine
- advanced fraud heuristics
- indoor BLE triangulation
- offline-first sync

NOT required for MVP.

---

# 28. Final Attendance Philosophy

The APAS attendance engine is designed around:
- layered validation
- low-friction attendance
- replay-resistant architecture
- mobile practicality
- classroom reliability

The attendance system intentionally prioritizes:
- operational stability
- anti-proxy protection
- fast attendance flow
- scalable backend validation

over unnecessary system complexity.
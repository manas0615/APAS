# APAS — Attendance Engine Architecture

Version: 1.0  
Project Name: APAS (Anti-Proxy Attendance System)  
Document Type: Attendance Engine Design  
Core Module: Attendance Validation Engine

---

# 1. Introduction

The Attendance Engine is the core operational module of APAS.

It is responsible for:
- creating attendance sessions
- generating rotating tokens
- validating attendance requests
- preventing replay attacks
- preventing duplicate attendance
- coordinating BLE + QR workflows
- recording attendance securely

This module is the heart of the anti-proxy architecture.

---

# 2. Attendance Engine Goals

The Attendance Engine must:

- validate attendance securely
- remain lightweight
- support low-end devices
- minimize latency
- prevent replay attacks
- support BLE + QR fallback
- support real-time attendance tracking

---

# 3. Core Responsibilities

| Responsibility | Description |
|---|---|
| Session Creation | Create lecture sessions |
| Token Generation | Generate rotating signed tokens |
| BLE Coordination | Support BLE attendance flow |
| QR Coordination | Support QR fallback flow |
| Attendance Validation | Validate attendance requests |
| Fraud Prevention | Detect invalid attempts |
| Logging | Record attendance + fraud |
| Session Expiry | Auto-expire sessions |

---

# 4. Attendance Session Lifecycle

The engine operates around lecture attendance sessions.

---

# 4.1 Session Lifecycle Overview

```text
Faculty Starts Session
        ↓
Attendance Session Created
        ↓
Signed Token Generated
        ↓
BLE Broadcast Starts
        ↓
QR Display Starts
        ↓
Students Submit Attendance
        ↓
Validation Pipeline Executes
        ↓
Attendance Stored
        ↓
Session Expires / Closed
```

---

# 5. Session Creation Flow

---

# 5.1 Faculty Creates Session

Faculty selects:
- subject
- class
- division

Then taps:
"Start Attendance"

---

# 5.2 Backend Actions

Backend performs:

1. Validate faculty permissions
2. Validate subject allocation
3. Check duplicate active sessions
4. Create attendance session
5. Generate initial signed token
6. Return session metadata

---

# 5.3 Session Object

Example:

```json
{
  "session_id": "uuid",
  "faculty_id": "uuid",
  "subject_id": "uuid",
  "class_id": "uuid",
  "session_start": "timestamp",
  "session_end": "timestamp",
  "is_active": true
}
```

---

# 6. Token Architecture

---

# 6.1 Token Philosophy

Attendance tokens are:
- short-lived
- cryptographically signed
- periodically rotated
- session-specific

Purpose:
prevent replay and QR sharing.

---

# 6.2 Token Rotation

Tokens rotate every:
30 seconds

---

# 6.3 Token Lifetime

| Property | Value |
|---|---|
| Rotation Interval | 30 seconds |
| Expiry Duration | 30 seconds |
| Grace Buffer | 5 seconds |

---

# 6.4 Token Payload Structure

Example payload:

```json
{
  "session_id": "uuid",
  "subject_id": "CNS301",
  "issued_at": 1748250000,
  "expires_at": 1748250030
}
```

---

# 6.5 Token Signing

Tokens signed using:
HMAC-SHA256

---

# 6.6 Signing Input

```text
session_id + subject_id + issued_at + expires_at
```

---

# 6.7 Generated Token Format

```text
BASE64(payload).signature
```

---

# 6.8 Validation Requirements

Backend must validate:
- token integrity
- token expiry
- token ownership
- active session status

---

# 7. BLE Attendance Flow

---

# 7.1 BLE Philosophy

BLE is used ONLY for:
- proximity validation
- lightweight token distribution

NOT:
- pairing
- persistent connections
- heavy communication

---

# 7.2 BLE Attendance Workflow

```text
Faculty App Broadcasts Token
          ↓
Student App Scans Nearby BLE
          ↓
Student Receives Token
          ↓
Student Sends Attendance Request
          ↓
Backend Validates Request
```

---

# 7.3 BLE Attendance Packet

BLE payload contains:
- signed token
- rotating UUID
- expiry timestamp

Payload must remain lightweight.

---

# 7.4 BLE Scan Constraints

Student app:
- scans briefly
- only during attendance marking
- stops scanning after success

Purpose:
reduce battery usage.

---

# 8. QR Attendance Flow

---

# 8.1 QR Purpose

QR acts as:
- BLE fallback
- compatibility layer
- emergency attendance method

---

# 8.2 QR Workflow

```text
Faculty Displays QR
        ↓
Student Scans QR
        ↓
Signed Token Extracted
        ↓
Attendance Request Sent
```

---

# 8.3 QR Rotation

QR rotates every:
30 seconds

---

# 8.4 QR Security

QR tokens:
- must never be static
- must expire rapidly
- must always be signed

---

# 9. Attendance Submission Flow

---

# 9.1 Student Attendance Request

Student submits:
- JWT token
- attendance token
- GPS coordinates
- device UUID
- attendance method

---

# 9.2 Example Request

```json
{
  "attendance_token": "signed_token",
  "latitude": 18.5204,
  "longitude": 73.8567,
  "device_uuid": "device-id",
  "attendance_method": "BLE"
}
```

---

# 10. Attendance Validation Pipeline

This is the MOST CRITICAL PART of the engine.

ALL attendance requests pass through this exact pipeline.

---

# 10.1 Validation Pipeline Order

```text
1. Validate JWT
2. Validate Student Account
3. Validate Device Identity
4. Validate Active Session
5. Validate Token Signature
6. Validate Token Expiry
7. Validate Session Timing
8. Validate Geofence
9. Check Duplicate Attendance
10. Store Attendance
11. Return Success
```

---

# 10.2 Validation Rules

---

## Step 1 — JWT Validation

Reject if:
- invalid token
- expired session
- unauthorized role

---

## Step 2 — Student Validation

Reject if:
- inactive student
- blocked account

---

## Step 3 — Device Validation

Reject if:
- unknown device
- mismatched device UUID

---

## Step 4 — Session Validation

Reject if:
- inactive session
- expired session
- invalid subject mapping

---

## Step 5 — Token Signature Validation

Reject if:
- invalid HMAC signature
- tampered token

---

## Step 6 — Token Expiry Validation

Reject if:
- token expired
- token reused

---

## Step 7 — Timing Validation

Reject if:
- outside attendance window

---

## Step 8 — Geofence Validation

Reject if:
- outside campus polygon

---

## Step 9 — Duplicate Validation

Reject if:
attendance already marked.

---

## Step 10 — Attendance Recording

Insert immutable attendance record.

---

# 11. Duplicate Prevention System

---

# 11.1 Duplicate Rules

One student may mark attendance only once per session.

---

# 11.2 Duplicate Detection

Backend checks:
- student_id
- session_id

against existing attendance_logs.

---

# 11.3 Duplicate Handling

Second attempt:
- rejected
- fraud log generated

---

# 12. Fraud Detection Integration

---

# 12.1 Fraud Cases

| Fraud Type | Description |
|---|---|
| DUPLICATE_ATTEMPT | Multiple attendance submissions |
| EXPIRED_TOKEN | Old token reuse |
| DEVICE_MISMATCH | Unauthorized device |
| INVALID_GEOFENCE | Outside campus |
| REPLAY_ATTACK | Token reuse |

---

# 12.2 Fraud Logging Flow

```text
Validation Failure
        ↓
Fraud Type Identified
        ↓
Fraud Log Stored
        ↓
Request Rejected
```

---

# 13. Attendance Session Expiry

---

# 13.1 Automatic Expiry

Sessions expire automatically after:
configured duration.

Default:
15 minutes.

---

# 13.2 Expiry Handling

Expired sessions:
- reject attendance
- stop BLE broadcast
- invalidate QR tokens

---

# 14. Manual Session Closure

Faculty may manually close attendance session.

After closure:
- tokens invalidated
- attendance blocked

---

# 15. Attendance Methods

---

# 15.1 Supported Methods

| Method | Description |
|---|---|
| BLE | Primary attendance method |
| QR | Fallback attendance method |

---

# 15.2 Method Logging

Attendance method stored in:
attendance_logs table.

---

# 16. Performance Requirements

---

# 16.1 Validation Latency

Target:
< 500 ms

---

# 16.2 Attendance Completion

Target:
< 5 seconds end-to-end

---

# 16.3 Concurrent Requests

Engine should support:
multiple simultaneous attendance requests.

---

# 17. Scalability Considerations

Future improvements may include:
- Redis replay cache
- distributed session management
- queue-based processing

NOT required for MVP.

---

# 18. Security Constraints

---

# 18.1 Client Trust Model

Clients are NEVER trusted.

All validation occurs server-side.

---

# 18.2 Token Trust Rules

Expired tokens always rejected.

---

# 18.3 Replay Prevention

Replay prevention achieved through:
- token expiry
- token rotation
- duplicate checks
- session validation

---

# 19. Failure Handling

---

# 19.1 BLE Failure

Fallback:
QR scanning.

---

# 19.2 GPS Failure

Attendance rejected gracefully.

---

# 19.3 Weak Internet

Temporary retry queue allowed.

---

# 19.4 Session Expiry

Return:
"Attendance session expired."

---

# 20. Logging Requirements

---

# 20.1 Attendance Logs

Successful attendance stores:
- student ID
- session ID
- timestamp
- method
- GPS coordinates

---

# 20.2 Fraud Logs

Failed attendance stores:
- reason
- timestamp
- device UUID
- coordinates

---

# 21. Offline Constraints

The engine does NOT allow:
offline attendance validation without eventual server verification.

Temporary queueing allowed ONLY for:
short-term network instability.

---

# 22. Future Enhancements

Potential future improvements:
- BLE beacon hardware
- NFC attendance
- anomaly detection
- AI fraud scoring
- classroom-level precision

---

# 23. Architecture Philosophy

The Attendance Engine prioritizes:
- security
- reliability
- lightweight operation
- low-end compatibility
- fast attendance flow

The engine intentionally avoids:
- heavy biometric processing
- complex realtime AI
- battery-intensive workflows

while still making proxy attendance practically infeasible through layered validation.
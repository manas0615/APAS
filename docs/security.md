# APAS — Security Architecture Document

Version: 1.0  
Project Name: APAS (Anti-Proxy Attendance System)  
Document Type: Security Architecture  
Architecture Model: BLE + Dynamic QR Hybrid Attendance System

---

# 1. Introduction

This document defines the complete security model for APAS.

The security architecture is designed to:
- eliminate proxy attendance
- prevent replay attacks
- secure attendance validation
- protect user sessions
- maintain auditability
- support low-end mobile devices
- remain lightweight and scalable

The system follows a:
> layered lightweight security approach

instead of relying on heavy biometric infrastructure.

---

# 2. Security Philosophy

APAS security is based on multiple independent validation layers.

No single layer secures the system.

Security emerges from the combination of:
- BLE proximity validation
- rotating signed tokens
- QR expiry
- JWT authentication
- device binding
- geofence validation
- duplicate prevention
- server-side verification

---

# 3. Security Objectives

---

# 3.1 Prevent Proxy Attendance

Prevent:
- QR sharing
- screenshot reuse
- remote attendance
- account sharing
- replay attacks

---

# 3.2 Maintain Lightweight Operation

Security mechanisms must:
- work on low-end Android devices
- minimize battery usage
- avoid expensive AI inference
- avoid continuous background processing

---

# 3.3 Ensure Auditability

All attendance activity must remain:
- traceable
- timestamped
- immutable
- reviewable

---

# 4. Threat Model

---

# 4.1 Threat Actors

| Actor | Goal |
|---|---|
| Student | Mark proxy attendance |
| Student Group | Share attendance tokens |
| Malicious User | Replay old tokens |
| External Attacker | Access APIs |
| Unauthorized Device | Fake attendance |

---

# 4.2 Attack Surface

| Surface | Risk |
|---|---|
| BLE Tokens | Replay |
| QR Codes | Screenshot sharing |
| JWT Tokens | Session hijacking |
| APIs | Unauthorized access |
| GPS | Location spoofing |
| Devices | Account sharing |

---

# 5. Security Layers

APAS uses seven independent security layers.

---

# 5.1 Layer 1 — JWT Authentication

Purpose:
- authenticate user identity

---

# 5.2 Layer 2 — Device Binding

Purpose:
- prevent account sharing

---

# 5.3 Layer 3 — Dynamic Signed Tokens

Purpose:
- prevent replay attacks

---

# 5.4 Layer 4 — BLE Proximity Validation

Purpose:
- verify classroom proximity

---

# 5.5 Layer 5 — Time Window Enforcement

Purpose:
- prevent delayed attendance usage

---

# 5.6 Layer 6 — Geofence Validation

Purpose:
- prevent remote attendance

---

# 5.7 Layer 7 — Duplicate Prevention

Purpose:
- prevent multiple attendance submissions

---

# 6. Authentication Security

---

# 6.1 Authentication Method

Authentication uses:
JWT (JSON Web Tokens)

---

# 6.2 Token Structure

Two-token architecture:

| Token | Purpose |
|---|---|
| Access Token | API access |
| Refresh Token | Session renewal |

---

# 6.3 Access Token Rules

| Rule | Value |
|---|---|
| Expiry | 15 minutes |
| Storage | Secure local storage |
| Transmission | HTTPS only |

---

# 6.4 Refresh Token Rules

| Rule | Value |
|---|---|
| Expiry | 7 days |
| Rotation | Recommended |
| Revocation | Supported |

---

# 6.5 Password Security

Passwords must:
- never be stored plaintext
- be hashed using bcrypt
- use secure salting

---

# 7. Device Binding Security

---

# 7.1 Purpose

Prevent:
- account sharing
- remote attendance fraud

---

# 7.2 Device Registration

On first login:
- device fingerprint generated
- device UUID stored
- app installation identity registered

---

# 7.3 Device Fingerprint Components

Possible components:
- generated UUID
- platform signature
- app instance ID

Do NOT use invasive hardware identifiers.

---

# 7.4 Device Validation

Each attendance request validates:
- account identity
- registered device identity

---

# 7.5 Unauthorized Device Flow

If mismatch detected:
- attendance rejected
- fraud log created
- optional re-verification triggered

---

# 8. Dynamic Attendance Token Security

---

# 8.1 Purpose

Prevent:
- replay attacks
- QR sharing
- old token reuse

---

# 8.2 Token Lifecycle

```text
Session Starts
      ↓
Signed Token Generated
      ↓
Token Broadcast via BLE
      ↓
Token Displayed as QR
      ↓
Token Expires
      ↓
New Token Generated
```

---

# 8.3 Token Rotation

Tokens rotate every:
30 seconds

---

# 8.4 Token Expiry

Expired tokens rejected immediately.

---

# 8.5 Cryptographic Signing

Tokens signed using:
HMAC-SHA256

---

# 8.6 Signing Payload

Example payload:

```json
{
  "session_id": "abc123",
  "subject_id": "CNS301",
  "timestamp": 1748250000,
  "expiry": 1748250030
}
```

---

# 8.7 Signature Validation

Backend validates:
- integrity
- timestamp
- expiry
- session ownership

---

# 9. BLE Security Architecture

---

# 9.1 BLE Philosophy

BLE is used ONLY for:
- lightweight token broadcasting
- proximity validation

NOT:
- pairing
- persistent communication
- large payload transfer

---

# 9.2 BLE Broadcast Security

BLE packets contain:
- signed token
- rotating UUID
- expiry timestamp

---

# 9.3 BLE Rotation

BLE identifiers rotate every:
30 seconds

---

# 9.4 Replay Prevention

Old BLE packets become invalid after expiry.

---

# 9.5 BLE Scan Constraints

Student app scans only during attendance marking.

Avoid:
- continuous background scanning
- battery drain

---

# 9.6 BLE Security Limitations

BLE alone is NOT trusted.

BLE is only one validation layer.

Server-side verification remains mandatory.

---

# 10. QR Security Architecture

---

# 10.1 QR Purpose

QR acts as:
- fallback attendance method
- compatibility mechanism

---

# 10.2 QR Rotation

QR rotates every:
30 seconds

---

# 10.3 QR Expiry

Expired QR rejected immediately.

---

# 10.4 QR Security Principles

QR tokens:
- must never be static
- must never remain reusable
- must always be signed

---

# 10.5 Screenshot Sharing Prevention

Protection mechanisms:
- short expiry
- token rotation
- session validation
- device binding
- geofence validation

---

# 11. Time Window Security

---

# 11.1 Purpose

Prevent:
- delayed attendance
- session abuse

---

# 11.2 Attendance Window

Example:
09:55 AM → 10:15 AM

---

# 11.3 Window Enforcement

Backend validates:
- session start time
- session end time
- token expiry

---

# 12. Geofence Security

---

# 12.1 Purpose

Prevent:
- remote attendance
- off-campus attendance

---

# 12.2 Validation Method

Student coordinates validated against:
- campus polygon
- optional classroom radius

---

# 12.3 GPS Fetch Strategy

GPS requested ONLY during attendance marking.

Purpose:
- privacy
- battery optimization

---

# 12.4 GPS Spoofing Awareness

GPS alone is NOT trusted.

GPS validation combined with:
- BLE proximity
- device validation
- token signing

---

# 13. Duplicate Attendance Protection

---

# 13.1 Rule

One attendance entry per:
- student
- subject
- session

---

# 13.2 Duplicate Detection

Backend checks:
- existing attendance record
- active session mapping

---

# 13.3 Duplicate Handling

Second attendance request:
- rejected
- logged as suspicious

---

# 14. API Security

---

# 14.1 HTTPS Enforcement

ALL API communication uses HTTPS.

No HTTP allowed.

---

# 14.2 JWT Middleware

Protected endpoints require:
Authorization header.

---

# 14.3 Rate Limiting

Rate limiting required for:
- login attempts
- attendance endpoints
- token validation

---

# 14.4 Input Validation

ALL requests validated using:
Pydantic schemas.

---

# 14.5 SQL Injection Protection

Use:
- SQLAlchemy ORM
- parameterized queries

Never use raw unsanitized SQL.

---

# 15. Fraud Detection System

---

# 15.1 Fraud Events

| Fraud Type | Description |
|---|---|
| Duplicate Attendance | Multiple submissions |
| Expired Token | Old QR/BLE token |
| Replay Attempt | Reused packet |
| Invalid Device | Device mismatch |
| Invalid Geofence | Outside campus |
| Session Abuse | Invalid timing |

---

# 15.2 Fraud Log Data

Each fraud event stores:
- user ID
- timestamp
- IP address
- device ID
- GPS coordinates
- reason

---

# 16. Session Security

---

# 16.1 Attendance Session Ownership

Only session creator may:
- close session
- modify session
- override attendance

---

# 16.2 Session Expiry

Expired sessions automatically invalidated.

---

# 16.3 Concurrent Session Restrictions

Prevent:
multiple active sessions for same:
- class
- subject
- timetable slot

---

# 17. Data Protection

---

# 17.1 Sensitive Data

Sensitive data includes:
- passwords
- JWT tokens
- device identifiers

---

# 17.2 Storage Rules

Passwords:
- hashed only

JWT:
- secure local storage

Attendance logs:
- immutable records

---

# 17.3 Logging Restrictions

Never log:
- passwords
- raw JWT tokens
- secrets

---

# 18. Mobile Security

---

# 18.1 Secure Storage

Use:
expo-secure-store

for:
- JWT storage
- session persistence

---

# 18.2 Root/Jailbreak Awareness

Optional future enhancement:
- rooted device detection

NOT required for MVP.

---

# 18.3 Debug Protection

Production builds should:
- disable debug logs
- disable verbose errors

---

# 19. Infrastructure Security

---

# 19.1 Secret Management

Secrets stored via:
environment variables

Never hardcode:
- JWT secrets
- DB credentials
- API keys

---

# 19.2 Database Security

Use:
- strong DB passwords
- restricted access
- encrypted connections

---

# 19.3 Backup Security

Backups must:
- remain encrypted
- remain access-controlled

---

# 20. Auditability

---

# 20.1 Immutable Logs

Attendance records should remain:
append-only.

---

# 20.2 Administrative Visibility

Admins can:
- review fraud attempts
- review overrides
- review attendance history

---

# 21. Security Constraints

---

# 21.1 MVP Exclusions

The MVP intentionally excludes:
- facial recognition
- biometric authentication
- continuous device tracking

---

# 21.2 Lightweight Security Focus

Security mechanisms must remain:
- scalable
- low-cost
- battery efficient
- compatible with low-end devices

---

# 22. Future Security Enhancements

Potential future additions:
- Redis replay cache
- anomaly detection
- rooted device blocking
- behavioral analytics
- hardware-backed attestation

---

# 23. Security Failure Handling

---

# 23.1 BLE Failure

Fallback:
QR scanning.

---

# 23.2 GPS Failure

Attendance rejected gracefully.

---

# 23.3 Expired Token

Prompt:
"Session expired."

---

# 23.4 Invalid Device

Prompt:
"Unauthorized device detected."

---

# 24. Final Security Philosophy

APAS security is built around:
- lightweight layered validation
- server-side trust
- cryptographic integrity
- operational practicality

The system intentionally avoids:
- heavy AI
- invasive tracking
- expensive biometric infrastructure

while still making proxy attendance practically infeasible through the combination of:
- rotating cryptographic tokens
- BLE proximity
- geofence checks
- device binding
- strict validation pipelines.
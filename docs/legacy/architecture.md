# APAS — System Architecture Document

Version: 1.0  
Project Name: APAS (Anti-Proxy Attendance System)  
Document Type: System Architecture  
Architecture Model: BLE + Dynamic QR Hybrid Attendance System

---

# 1. Introduction

This document defines the complete technical architecture of APAS.

The architecture is designed around:
- security
- scalability
- low-end device compatibility
- deployment simplicity
- real-time attendance validation
- operational reliability

The system follows a modular service-oriented architecture with:
- mobile clients
- REST APIs
- realtime communication
- cryptographic token validation
- BLE-based proximity verification

---

# 2. High-Level Architecture

```text
+------------------------------------------------------+
|                    APAS Ecosystem                    |
+------------------------------------------------------+

    STUDENT APP           FACULTY APP
         |                     |
         |                     |
         +---------+-----------+
                   |
                   |
          HTTPS REST API
                   |
                   |
         +-------------------+
         |   FastAPI Server  |
         +-------------------+
                   |
         +---------+----------+
         |                    |
         |                    |
    PostgreSQL          Realtime Layer
      Database           (WebSockets)
         |
         |
   Fraud Logs / Reports
```

---

# 3. System Components

The system consists of five major layers:

| Layer | Responsibility |
|---|---|
| Mobile Layer | Student + faculty interaction |
| API Layer | Business logic + validation |
| Security Layer | Token signing + auth |
| Database Layer | Persistent storage |
| Realtime Layer | Live attendance updates |

---

# 4. Core Architectural Principles

---

# 4.1 Security-First Design

Attendance validation must never trust client-side data alone.

All critical validation occurs server-side.

---

# 4.2 Lightweight Client Architecture

Mobile apps should:
- minimize battery usage
- minimize RAM usage
- avoid heavy background tasks
- avoid unnecessary processing

---

# 4.3 Layered Security

Security depends on:
- token signing
- BLE proximity
- time windows
- geofence validation
- device binding
- duplicate prevention

No single layer alone secures the system.

---

# 4.4 Modular Services

Core services must remain independent:

| Service | Responsibility |
|---|---|
| Auth Service | Authentication |
| Attendance Engine | Session validation |
| BLE Service | Proximity broadcasting |
| QR Service | QR generation |
| Notification Service | Alerts |
| Fraud Service | Fraud detection |

---

# 5. Technology Stack

---

# 5.1 Mobile Layer

## Framework
React Native + Expo

---

## Primary Libraries

| Library | Purpose |
|---|---|
| react-native-ble-plx | BLE scanning/broadcasting |
| expo-camera | QR scanning |
| react-navigation | Navigation |
| react-query | API state |
| Zustand | Lightweight state management |
| expo-location | GPS access |
| expo-secure-store | Secure token storage |

---

# 5.2 Backend Layer

## Framework
FastAPI

---

## Core Backend Libraries

| Library | Purpose |
|---|---|
| FastAPI | REST API |
| SQLAlchemy | ORM |
| Alembic | Migrations |
| Pydantic | Validation |
| python-jose | JWT |
| passlib | Password hashing |
| asyncpg | PostgreSQL driver |

---

# 5.3 Database Layer

## Database
PostgreSQL

---

# 5.4 Hosting Layer

## Recommended MVP Hosting

| Service | Purpose |
|---|---|
| Railway | Fast deployment |
| Supabase | PostgreSQL |
| Render | Alternative hosting |

---

# 6. Mobile Architecture

The mobile application contains two operational modes:

| Mode | User |
|---|---|
| Student Mode | Students |
| Faculty Mode | Faculty |

---

# 6.1 Student App Responsibilities

Student app handles:
- login
- BLE scanning
- QR scanning
- GPS fetch
- attendance requests
- attendance dashboard

---

# 6.2 Faculty App Responsibilities

Faculty app handles:
- session creation
- BLE broadcasting
- QR generation
- live attendance monitoring

---

# 7. Backend Architecture

The backend follows a modular layered structure.

---

# 7.1 Backend Folder Structure

```text
backend/
│
├── app/
│   ├── api/
│   ├── core/
│   ├── models/
│   ├── schemas/
│   ├── services/
│   ├── repositories/
│   ├── middleware/
│   ├── websocket/
│   ├── utils/
│   └── main.py
```

---

# 7.2 Backend Layers

| Layer | Responsibility |
|---|---|
| API Layer | Routes/endpoints |
| Service Layer | Business logic |
| Repository Layer | Database access |
| Core Layer | Security/config |
| Utility Layer | Shared utilities |

---

# 8. Authentication Architecture

Authentication uses JWT.

---

# 8.1 Auth Flow

```text
User Login
    ↓
Credential Validation
    ↓
JWT Access Token Issued
    ↓
Refresh Token Issued
    ↓
Secure Client Storage
```

---

# 8.2 Access Token Usage

Each protected request includes:

```http
Authorization: Bearer <token>
```

---

# 8.3 Token Expiry

| Token | Duration |
|---|---|
| Access Token | 15 minutes |
| Refresh Token | 7 days |

---

# 9. Device Binding Architecture

---

# 9.1 Device Fingerprinting

Each device stores:
- generated device UUID
- app installation ID
- platform metadata

---

# 9.2 Validation Flow

Backend validates:
- student account
- registered device
- active session

---

# 10. Attendance Architecture

---

# 10.1 Attendance Session Lifecycle

```text
Faculty Starts Session
        ↓
Backend Generates Session
        ↓
Signed Token Generated
        ↓
BLE Broadcast Starts
        ↓
QR Generated
        ↓
Students Mark Attendance
        ↓
Validation Pipeline
        ↓
Attendance Stored
        ↓
Session Closed
```

---

# 10.2 Attendance Session Components

| Component | Purpose |
|---|---|
| Session ID | Unique lecture session |
| Subject ID | Lecture subject |
| Faculty ID | Session owner |
| Token Rotation | Anti-replay |
| Expiry Window | Time restriction |

---

# 11. BLE Architecture

---

# 11.1 BLE Design Philosophy

BLE is used ONLY for:
- proximity verification
- lightweight token transfer

NOT:
- device pairing
- large payload transfer
- persistent connections

---

# 11.2 BLE Workflow

```text
Faculty App Broadcasts Token
           ↓
Student App Scans Nearby BLE
           ↓
Token Retrieved
           ↓
Attendance Validation Request
```

---

# 11.3 BLE Packet Design

BLE packets contain:
- session identifier
- encrypted token
- expiry timestamp
- rotating UUID

Payload must remain lightweight.

---

# 11.4 BLE Rotation

BLE UUID rotates every:
30 seconds

Purpose:
- prevent replay
- prevent packet reuse

---

# 12. QR Architecture

QR acts as fallback attendance method.

---

# 12.1 QR Workflow

```text
Faculty Generates QR
       ↓
QR Rotates Every 30 Seconds
       ↓
Student Scans QR
       ↓
Token Extracted
       ↓
Attendance Request Sent
```

---

# 12.2 QR Payload

Contains:
- session ID
- signed token
- timestamp
- expiry

---

# 13. Attendance Validation Pipeline

ALL attendance requests pass through server-side validation.

---

# 13.1 Validation Steps

```text
1. Validate JWT
2. Validate Session
3. Validate Token Signature
4. Validate Expiry
5. Validate Timetable Slot
6. Validate Geofence
7. Validate Device
8. Validate Duplicate Attendance
9. Record Attendance
```

---

# 14. Database Architecture

---

# 14.1 Core Tables

| Table | Purpose |
|---|---|
| students | Student records |
| faculty | Faculty records |
| subjects | Subject data |
| attendance_sessions | Lecture sessions |
| attendance_logs | Attendance records |
| fraud_logs | Fraud attempts |
| device_registry | Registered devices |

---

# 14.2 Database Principles

- normalized structure
- indexed frequently queried fields
- immutable attendance logs
- audit-friendly records

---

# 15. Realtime Architecture

Realtime communication used for:
- live attendance count
- dashboard updates

---

# 15.1 WebSocket Usage

Faculty dashboard connects via:
- WebSockets

for live session monitoring.

---

# 16. Notification Architecture

Push notifications handled via:
Firebase Cloud Messaging (FCM)

---

# 16.1 Notification Types

| Type | Purpose |
|---|---|
| Attendance Shortage | Warning |
| Attendance Confirmation | Success |
| Session Alerts | Optional |

---

# 17. Offline Strategy

System must tolerate weak internet conditions.

---

# 17.1 Offline Queue

If attendance request fails:
- request temporarily cached
- retry attempted automatically

---

# 17.2 Offline Constraints

Offline mode:
- limited duration
- requires valid session
- cannot bypass security validation

---

# 18. Geofence Architecture

---

# 18.1 Location Fetch Strategy

GPS requested ONLY during attendance marking.

Purpose:
- reduce battery usage
- improve privacy

---

# 18.2 Validation Method

Backend validates coordinates against:
- campus polygon
- optional classroom radius

---

# 19. Fraud Detection Architecture

Fraud engine records suspicious activity.

---

# 19.1 Fraud Cases

| Fraud Type | Description |
|---|---|
| Duplicate Attendance | Same student twice |
| Expired Token | Old token reuse |
| Replay Attack | Reused BLE/QR token |
| Device Mismatch | Unauthorized device |
| Invalid Geofence | Outside campus |

---

# 20. Security Architecture

---

# 20.1 Security Layers

| Layer | Protection |
|---|---|
| JWT | Auth protection |
| HMAC Tokens | Token integrity |
| Expiry Windows | Replay prevention |
| BLE Proximity | Physical presence |
| Device Binding | Account sharing prevention |
| Geofence | Remote attendance prevention |

---

# 20.2 Cryptographic Signing

Attendance tokens signed using:
HMAC-SHA256

---

# 21. Scalability Strategy

The architecture supports future:
- multi-department deployment
- multi-college deployment
- SaaS architecture evolution

---

# 21.1 Horizontal Scaling

Future scaling possible through:
- stateless APIs
- managed PostgreSQL
- container deployment

---

# 22. Deployment Architecture

---

# 22.1 Initial Deployment

```text
Student App
Faculty App
       ↓
Cloud API
       ↓
PostgreSQL Database
```

---

# 22.2 Future Deployment

Potential future additions:
- CDN
- Redis caching
- load balancer
- microservices

---

# 23. Low-End Device Optimization

---

# 23.1 Optimization Goals

System must:
- minimize BLE usage
- minimize background tasks
- avoid heavy animations
- minimize network requests

---

# 23.2 Explicit Exclusions

The architecture intentionally avoids:
- realtime facial recognition
- continuous GPS tracking
- heavy AI inference
- large media uploads

---

# 24. Failure Handling

---

# 24.1 BLE Failure

Fallback:
QR scanning.

---

# 24.2 Internet Failure

Temporary offline queue.

---

# 24.3 Session Expiry

Expired sessions rejected immediately.

---

# 24.4 Duplicate Requests

Idempotent validation required.

---

# 25. Monitoring & Logging

---

# 25.1 System Logs

Backend logs:
- API requests
- errors
- fraud attempts
- session events

---

# 25.2 Analytics Logs

Track:
- attendance success rate
- BLE failure rate
- QR fallback usage

---

# 26. Future Architecture Scope

Potential future upgrades:
- Redis
- Kafka
- microservices
- ERP connectors
- AI analytics
- classroom BLE beacons

---

# 27. Final Architectural Philosophy

APAS is designed around:
- lightweight infrastructure
- layered security
- operational reliability
- practical deployment constraints

The system prioritizes:
- real-world usability
- low-end device support
- fast attendance workflows
- scalable backend validation

over unnecessary architectural complexity.
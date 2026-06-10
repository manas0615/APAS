# APAS — Authentication Module Specification

Version: 1.0  
Project Name: APAS (Anti-Proxy Attendance System)  
Document Type: Authentication Module Implementation  
Module Priority: CRITICAL  
Primary Stack: FastAPI + PostgreSQL + React Native

---

# 1. Introduction

This document defines the complete authentication architecture for APAS.

The authentication system is responsible for:
- student login
- faculty login
- JWT authentication
- refresh tokens
- device binding
- protected routes
- session persistence
- secure mobile storage

This is one of the MOST CRITICAL modules in APAS because:
- every attendance request depends on authentication
- attendance fraud prevention depends on device identity
- BLE attendance validation depends on trusted sessions

---

# 2. Authentication Philosophy

The APAS authentication system follows these principles:

---

# 2.1 Stateless Authentication

Use:
JWT-based authentication.

Avoid:
server-side sessions.

---

# 2.2 Device-Aware Security

Every user account is linked to:
a registered device UUID.

Purpose:
reduce proxy attendance abuse.

---

# 2.3 Mobile-Optimized UX

Authentication flow should:
- remain fast
- persist sessions
- minimize repeated logins

---

# 2.4 Secure Token Storage

Tokens stored ONLY using:
secure encrypted storage.

Never use:
AsyncStorage for JWTs.

---

# 2.5 Backend Validation First

Frontend is NEVER trusted.

All auth validation occurs server-side.

---

# 3. Authentication Architecture

---

# 3.1 High-Level Flow

```text
User Login
    ↓
Credential Validation
    ↓
Device Validation
    ↓
JWT Generation
    ↓
Refresh Token Generation
    ↓
Secure Storage
    ↓
Protected API Access
```

---

# 4. Supported User Types

| Role | Description |
|---|---|
| STUDENT | Marks attendance |
| FACULTY | Creates sessions |
| ADMIN | Administrative control |

---

# 5. Authentication Stack

---

# 5.1 Backend

| Technology | Purpose |
|---|---|
| FastAPI | Backend framework |
| PostgreSQL | User storage |
| SQLAlchemy | ORM |
| Pydantic | Validation |
| python-jose | JWT handling |
| passlib[bcrypt] | Password hashing |

---

# 5.2 Mobile

| Technology | Purpose |
|---|---|
| Expo Secure Store | Secure token storage |
| Axios | API client |
| Zustand | Auth state |
| React Query | API caching |

---

# 6. Folder Structure

---

# 6.1 Backend Structure

```text
backend/
│
├── app/
│   ├── api/
│   │   └── auth/
│   │       ├── routes.py
│   │       ├── dependencies.py
│   │       └── validators.py
│   │
│   ├── core/
│   │   ├── security.py
│   │   ├── config.py
│   │   └── auth.py
│   │
│   ├── models/
│   │   ├── student.py
│   │   ├── faculty.py
│   │   └── device.py
│   │
│   ├── schemas/
│   │   └── auth.py
│   │
│   ├── services/
│   │   └── auth_service.py
│   │
│   └── middleware/
│       └── jwt_middleware.py
```

---

# 6.2 Mobile Structure

```text
mobile/
│
├── src/
│   ├── screens/auth/
│   ├── services/auth/
│   ├── store/
│   ├── hooks/
│   ├── api/
│   └── utils/
```

---

# 7. Database Tables

---

# 7.1 Student Table

Required fields:

| Field | Type |
|---|---|
| id | UUID |
| prn | String |
| full_name | String |
| password_hash | String |
| device_uuid | String |
| is_active | Boolean |

---

# 7.2 Faculty Table

Required fields:

| Field | Type |
|---|---|
| id | UUID |
| faculty_code | String |
| full_name | String |
| password_hash | String |
| is_active | Boolean |

---

# 7.3 Device Registry Table

Purpose:
track authorized devices.

| Field | Type |
|---|---|
| id | UUID |
| user_id | UUID |
| device_uuid | String |
| device_name | String |
| platform | String |
| created_at | Timestamp |

---

# 8. JWT Architecture

---

# 8.1 Access Token

Purpose:
authorize API requests.

Short-lived.

---

# 8.2 Refresh Token

Purpose:
generate new access tokens.

Longer-lived.

---

# 8.3 JWT Payload

Example:

```json
{
  "sub": "user_uuid",
  "role": "STUDENT",
  "exp": 1748250030
}
```

---

# 8.4 JWT Algorithm

Recommended:

```text
HS256
```

---

# 9. Password Security

---

# 9.1 Password Hashing

Use:
bcrypt

Never store:
plain-text passwords.

---

# 9.2 Password Rules

Minimum:
- 8 characters

Recommended:
- uppercase
- lowercase
- numbers

---

# 9.3 Password Verification

Always use:
constant-time comparison.

---

# 10. Device Binding Architecture

---

# 10.1 Purpose

Reduce:
proxy attendance abuse.

---

# 10.2 Device UUID Generation

Generate UUID on:
first app install.

Persist securely.

---

# 10.3 First Login Flow

```text
Login Attempt
    ↓
No Existing Device
    ↓
Register Device
    ↓
Save Device UUID
```

---

# 10.4 Existing Device Validation

```text
Login Attempt
    ↓
Compare Device UUID
    ↓
Match → Allow
Mismatch → Reject
```

---

# 10.5 Device Change Policy

Future admin override possible.

NOT required for MVP.

---

# 11. API Endpoints

---

# 11.1 Student Login

```http
POST /auth/student/login
```

---

## Request

```json
{
  "prn": "2024CS001",
  "password": "password123",
  "device_uuid": "device-id"
}
```

---

## Response

```json
{
  "success": true,
  "data": {
    "access_token": "jwt",
    "refresh_token": "jwt",
    "student": {
      "id": "uuid",
      "full_name": "John Doe"
    }
  }
}
```

---

# 11.2 Faculty Login

```http
POST /auth/faculty/login
```

---

# 11.3 Refresh Token

```http
POST /auth/refresh
```

---

# 11.4 Logout

```http
POST /auth/logout
```

---

# 12. Auth Middleware

---

# 12.1 JWT Middleware Responsibilities

Validate:
- token existence
- token signature
- token expiry
- role permissions

---

# 12.2 Protected Route Flow

```text
Incoming Request
      ↓
Extract JWT
      ↓
Validate JWT
      ↓
Load User
      ↓
Inject User Context
      ↓
Continue Request
```

---

# 13. Role-Based Access Control

---

# 13.1 Student Permissions

Can:
- mark attendance
- view history
- view percentage

Cannot:
- create sessions

---

# 13.2 Faculty Permissions

Can:
- create sessions
- end sessions
- export attendance

---

# 13.3 Admin Permissions

Can:
- manage users
- view fraud logs
- override attendance

---

# 14. Mobile Authentication Flow

---

# 14.1 Login Flow

```text
User Login
    ↓
API Authentication
    ↓
Receive Tokens
    ↓
Store Securely
    ↓
Navigate To Dashboard
```

---

# 14.2 Session Persistence

User remains logged in across:
app restarts.

---

# 14.3 Auto Refresh Flow

```text
Access Token Expired
        ↓
Use Refresh Token
        ↓
Generate New Access Token
```

---

# 15. Secure Storage

---

# 15.1 Storage Technology

Use:

```text
expo-secure-store
```

---

# 15.2 Stored Values

Store securely:
- access token
- refresh token
- device UUID

---

# 15.3 Never Store

Never store:
- raw passwords
- secret keys

---

# 16. Zustand Auth Store

---

# 16.1 Required State

```text
user
accessToken
refreshToken
isAuthenticated
loading
```

---

# 16.2 Required Actions

```text
login()
logout()
refreshSession()
restoreSession()
```

---

# 17. Axios API Client

---

# 17.1 Responsibilities

Handle:
- JWT injection
- token refresh
- retry logic
- auth failures

---

# 17.2 Interceptor Flow

```text
Request
   ↓
Inject JWT
   ↓
Send Request
   ↓
401 Response?
   ↓
Refresh Token
   ↓
Retry Request
```

---

# 18. Validation Rules

---

# 18.1 Backend Validation

Validate:
- required fields
- device UUID
- user existence
- active account

---

# 18.2 Frontend Validation

Validate:
- empty fields
- password length
- network state

---

# 19. Error Handling

---

# 19.1 Common Error Codes

| Code | Meaning |
|---|---|
| INVALID_CREDENTIALS | Wrong login |
| DEVICE_MISMATCH | Unauthorized device |
| ACCOUNT_DISABLED | Disabled account |
| TOKEN_EXPIRED | JWT expired |

---

# 19.2 Mobile Error UX

Errors must be:
- short
- clear
- actionable

Example:

```text
This device is not authorized for this account.
```

---

# 20. Security Constraints

---

# 20.1 HTTPS Mandatory

Never allow:
HTTP in production.

---

# 20.2 JWT Expiry Required

Access tokens MUST expire.

---

# 20.3 Refresh Token Rotation

Future enhancement possible.

Not required for MVP.

---

# 20.4 Brute Force Protection

Recommended:
rate limiting on login routes.

---

# 21. Logging

---

# 21.1 Log Events

Log:
- login attempts
- failed logins
- device mismatches
- refresh attempts

---

# 21.2 Never Log

Never log:
- passwords
- raw JWTs

---

# 22. Recommended Backend Implementation Order

```text
Config
    ↓
JWT Helpers
    ↓
Password Hashing
    ↓
Models
    ↓
Schemas
    ↓
Routes
    ↓
Middleware
```

---

# 23. Recommended Mobile Implementation Order

```text
Secure Storage
    ↓
Auth Store
    ↓
Login Screens
    ↓
Axios Client
    ↓
Session Restore
```

---

# 24. Required Testing

---

# 24.1 Backend Tests

Test:
- login
- invalid login
- expired JWT
- device mismatch
- refresh flow

---

# 24.2 Mobile Tests

Test:
- login persistence
- logout
- app restart restore
- invalid token recovery

---

# 25. MVP Constraints

The MVP intentionally avoids:
- OAuth
- SSO
- biometric auth
- social login

Reason:
focus on attendance reliability first.

---

# 26. Future Enhancements

Potential future additions:
- biometric unlock
- device reset panel
- multi-device approval
- institution SSO

NOT required for MVP.

---

# 27. Final Authentication Philosophy

The APAS authentication system is designed around:
- lightweight security
- device-aware validation
- fast mobile UX
- backend-first trust
- scalable JWT architecture

The auth module intentionally prioritizes:
- attendance integrity
- low-friction login
- session reliability
- mobile practicality

over unnecessary enterprise auth complexity.
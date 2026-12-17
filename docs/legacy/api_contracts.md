# APAS — API Contracts Document

Version: 1.0  
Project Name: APAS (Anti-Proxy Attendance System)  
Document Type: API Contracts Specification  
Backend Framework: FastAPI

---

# 1. Introduction

This document defines the complete API contract structure for APAS.

The API layer is responsible for:
- authentication
- attendance validation
- BLE + QR attendance workflows
- dashboards
- reporting
- fraud logging

The API architecture follows:
- REST principles
- JWT authentication
- JSON request/response structures
- strict schema validation

---

# 2. API Design Principles

---

# 2.1 RESTful Structure

APIs must:
- use predictable routes
- use standard HTTP methods
- remain resource-oriented

---

# 2.2 JSON Communication

ALL requests and responses use:
application/json

---

# 2.3 Server-Side Validation

Clients are NEVER trusted.

All critical validation occurs server-side.

---

# 2.4 Consistent Response Shapes

Every response should follow a standardized structure.

---

# 3. Base Configuration

---

# 3.1 Base URL

Example:

```text
https://api.apas.app/api/v1
```

---

# 3.2 Content Type

```http
Content-Type: application/json
```

---

# 3.3 Authentication Header

Protected routes require:

```http
Authorization: Bearer <jwt_token>
```

---

# 4. Standard Response Format

---

# 4.1 Success Response

```json
{
  "success": true,
  "message": "Operation successful",
  "data": {}
}
```

---

# 4.2 Error Response

```json
{
  "success": false,
  "message": "Validation failed",
  "error_code": "INVALID_TOKEN"
}
```

---

# 5. Authentication APIs

---

# 5.1 Student Login

## Endpoint

```http
POST /auth/student/login
```

---

## Request Body

```json
{
  "prn": "2024CS001",
  "password": "password123",
  "device_uuid": "device-id"
}
```

---

## Success Response

```json
{
  "success": true,
  "message": "Login successful",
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

## Error Cases

| Error Code | Description |
|---|---|
| INVALID_CREDENTIALS | Wrong login |
| DEVICE_MISMATCH | Unauthorized device |
| ACCOUNT_DISABLED | Inactive account |

---

# 5.2 Faculty Login

## Endpoint

```http
POST /auth/faculty/login
```

---

## Request Body

```json
{
  "faculty_code": "FAC001",
  "password": "password123"
}
```

---

# 5.3 Refresh Token

## Endpoint

```http
POST /auth/refresh
```

---

## Request Body

```json
{
  "refresh_token": "jwt"
}
```

---

# 5.4 Logout

## Endpoint

```http
POST /auth/logout
```

---

# 6. Attendance Session APIs

---

# 6.1 Create Attendance Session

## Endpoint

```http
POST /attendance/session/start
```

---

## Authorization

Faculty only.

---

## Request Body

```json
{
  "subject_id": "uuid",
  "class_id": "uuid"
}
```

---

## Success Response

```json
{
  "success": true,
  "message": "Attendance session started",
  "data": {
    "session_id": "uuid",
    "session_start": "timestamp",
    "session_end": "timestamp",
    "initial_token": "signed_token"
  }
}
```

---

## Validation Rules

Backend validates:
- faculty permissions
- subject allocation
- duplicate active sessions

---

# 6.2 End Attendance Session

## Endpoint

```http
POST /attendance/session/end
```

---

## Request Body

```json
{
  "session_id": "uuid"
}
```

---

# 6.3 Get Active Session

## Endpoint

```http
GET /attendance/session/active
```

---

# 7. Attendance APIs

---

# 7.1 Mark Attendance

## Endpoint

```http
POST /attendance/mark
```

---

## Authorization

Student only.

---

## Request Body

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

## attendance_method Values

| Value | Description |
|---|---|
| BLE | BLE attendance |
| QR | QR fallback |

---

## Success Response

```json
{
  "success": true,
  "message": "Attendance marked successfully",
  "data": {
    "attendance_id": "uuid",
    "marked_at": "timestamp"
  }
}
```

---

## Error Codes

| Error Code | Description |
|---|---|
| INVALID_TOKEN | Token invalid |
| TOKEN_EXPIRED | Token expired |
| INVALID_GEOFENCE | Outside campus |
| DUPLICATE_ATTENDANCE | Already marked |
| DEVICE_MISMATCH | Unauthorized device |
| SESSION_EXPIRED | Session ended |

---

# 7.2 Get Student Attendance History

## Endpoint

```http
GET /attendance/history
```

---

## Query Parameters

| Parameter | Required |
|---|---|
| subject_id | No |
| semester | No |

---

## Success Response

```json
{
  "success": true,
  "data": [
    {
      "subject": "Computer Networks",
      "date": "2026-05-26",
      "status": "PRESENT"
    }
  ]
}
```

---

# 7.3 Get Attendance Percentage

## Endpoint

```http
GET /attendance/percentage
```

---

## Success Response

```json
{
  "success": true,
  "data": {
    "overall_percentage": 82,
    "subjects": [
      {
        "subject_name": "DBMS",
        "percentage": 78
      }
    ]
  }
}
```

---

# 8. Faculty APIs

---

# 8.1 Live Attendance Count

## Endpoint

```http
GET /faculty/session/live-count/{session_id}
```

---

## Success Response

```json
{
  "success": true,
  "data": {
    "count": 48
  }
}
```

---

# 8.2 Session Attendance List

## Endpoint

```http
GET /faculty/session/attendance/{session_id}
```

---

## Success Response

```json
{
  "success": true,
  "data": [
    {
      "student_name": "John Doe",
      "marked_at": "timestamp",
      "method": "BLE"
    }
  ]
}
```

---

# 8.3 Manual Attendance Override

## Endpoint

```http
POST /faculty/attendance/override
```

---

## Request Body

```json
{
  "student_id": "uuid",
  "session_id": "uuid",
  "reason": "Medical emergency"
}
```

---

## Validation Rules

- reason required
- faculty authorization required
- override logged permanently

---

# 8.4 Export Attendance CSV

## Endpoint

```http
GET /faculty/export/csv
```

---

## Query Parameters

| Parameter | Required |
|---|---|
| subject_id | Yes |
| class_id | Yes |

---

# 9. Admin APIs

---

# 9.1 Create Student

## Endpoint

```http
POST /admin/student/create
```

---

## Request Body

```json
{
  "prn": "2024CS001",
  "full_name": "John Doe",
  "department_id": "uuid",
  "class_id": "uuid"
}
```

---

# 9.2 Create Faculty

## Endpoint

```http
POST /admin/faculty/create
```

---

# 9.3 Create Subject

## Endpoint

```http
POST /admin/subject/create
```

---

# 9.4 Get Fraud Logs

## Endpoint

```http
GET /admin/fraud-logs
```

---

## Success Response

```json
{
  "success": true,
  "data": [
    {
      "student_name": "John Doe",
      "fraud_type": "EXPIRED_TOKEN",
      "timestamp": "timestamp"
    }
  ]
}
```

---

# 10. Notification APIs

---

# 10.1 Get Notifications

## Endpoint

```http
GET /notifications
```

---

# 10.2 Mark Notification Read

## Endpoint

```http
POST /notifications/read
```

---

## Request Body

```json
{
  "notification_id": "uuid"
}
```

---

# 11. BLE Token APIs

---

# 11.1 Generate Rotating Token

## Endpoint

```http
GET /attendance/token/{session_id}
```

---

## Purpose

Faculty app retrieves latest rotating token.

---

## Success Response

```json
{
  "success": true,
  "data": {
    "token": "signed_token",
    "expires_at": 1748250030
  }
}
```

---

# 12. Geofence APIs

---

# 12.1 Get Campus Geofence

## Endpoint

```http
GET /geofence/campus
```

---

## Success Response

```json
{
  "success": true,
  "data": {
    "polygon": []
  }
}
```

---

# 13. WebSocket APIs

---

# 13.1 Live Attendance Updates

## Endpoint

```text
/ws/session/{session_id}
```

---

## Purpose

Realtime attendance count updates.

---

## Example Event

```json
{
  "event": "attendance_marked",
  "count": 45
}
```

---

# 14. Validation Rules

---

# 14.1 Required Validations

| Validation | Applies To |
|---|---|
| JWT Validation | Protected routes |
| Device Validation | Attendance APIs |
| Session Validation | Attendance APIs |
| Geofence Validation | Attendance marking |
| Duplicate Check | Attendance marking |

---

# 14.2 Schema Validation

ALL requests validated using:
Pydantic schemas.

---

# 15. Security Requirements

---

# 15.1 HTTPS Only

All API communication MUST use HTTPS.

---

# 15.2 JWT Required

Protected endpoints require valid JWT.

---

# 15.3 Rate Limiting

Apply rate limits to:
- login
- attendance marking
- token generation

---

# 15.4 Input Sanitization

Validate:
- strings
- UUIDs
- coordinates
- token payloads

---

# 16. Error Handling Philosophy

---

# 16.1 Clear Errors

Errors must:
- remain descriptive
- avoid leaking internals

---

# 16.2 Consistent Status Codes

| Status Code | Meaning |
|---|---|
| 200 | Success |
| 400 | Validation failure |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not found |
| 409 | Conflict |
| 500 | Internal server error |

---

# 17. Logging Requirements

APIs must log:
- attendance attempts
- fraud events
- authentication failures
- session creation

Do NOT log:
- passwords
- raw JWT tokens

---

# 18. API Versioning

Current version:

```text
/api/v1
```

Future versions:
- v2
- v3

must remain backward-compatible when possible.

---

# 19. Future API Scope

Potential future APIs:
- ERP integration
- timetable sync
- analytics APIs
- institution multi-tenancy

NOT required for MVP.

---

# 20. Final API Philosophy

The APAS API layer is designed around:
- strict validation
- layered security
- predictable contracts
- lightweight communication
- low-latency attendance flow

The API architecture intentionally prioritizes:
- operational reliability
- clean backend structure
- scalable validation pipelines
- security-first attendance processing.
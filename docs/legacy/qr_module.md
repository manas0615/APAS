# APAS — QR Module Implementation Specification

Version: 1.0  
Project Name: APAS (Anti-Proxy Attendance System)  
Document Type: QR Attendance Module  
Module Priority: IMPORTANT  
Primary Stack: React Native + FastAPI

---

# 1. Introduction

This document defines the complete QR attendance fallback system for APAS.

The QR module acts as:
- fallback attendance mechanism
- BLE failure recovery system
- compatibility layer for problematic devices

QR attendance exists because:
BLE behavior can vary heavily across Android devices.

The QR module guarantees:
attendance continuity even when BLE fails.

---

# 2. QR Philosophy

The APAS QR system follows these principles:

---

# 2.1 QR Is Fallback First

Primary attendance method:
BLE

QR exists for:
- BLE scan failures
- unsupported devices
- permission issues
- OEM Bluetooth instability

---

# 2.2 Dynamic QR Only

Static QR codes are NOT allowed.

QR tokens must:
- rotate every 30 seconds
- expire rapidly
- become invalid after expiry

---

# 2.3 Lightweight Scanning

QR scanning should:
- open quickly
- scan rapidly
- submit attendance immediately

---

# 2.4 Replay Resistance

QR screenshots should become useless after:
token expiry.

---

# 3. QR Architecture Overview

---

# 3.1 High-Level Flow

```text
Faculty Starts Session
        ↓
Backend Generates Token
        ↓
Faculty QR Generated
        ↓
Student Opens Scanner
        ↓
QR Token Retrieved
        ↓
Attendance Request Sent
        ↓
Backend Validation
```

---

# 4. QR System Components

| Component | Responsibility |
|---|---|
| QR Generator | Faculty QR generation |
| QR Renderer | Display dynamic QR |
| QR Scanner | Student scanning |
| Token Engine | Rotating tokens |
| Validation Pipeline | Attendance validation |

---

# 5. Recommended Libraries

---

# 5.1 QR Generation

Use:

```text
react-native-qrcode-svg
```

---

# 5.2 QR Scanning

Use:

```text
expo-camera
```

---

# 6. Mobile Folder Structure

```text
mobile/
│
├── src/
│   ├── services/qr/
│   │   ├── qrGenerator.ts
│   │   ├── qrScanner.ts
│   │   └── qrParser.ts
│   │
│   ├── hooks/
│   │   └── useQrScanner.ts
│   │
│   ├── screens/
│   │   └── qr/
│   │
│   └── components/
```

---

# 7. Dynamic QR Architecture

---

# 7.1 QR Rotation Philosophy

QR codes MUST:
- rotate every 30 seconds
- contain signed attendance tokens
- become invalid immediately after expiry

---

# 7.2 Rotation Lifecycle

```text
Generate Token
      ↓
Render QR
      ↓
30 Seconds Pass
      ↓
Generate New Token
      ↓
Replace QR
```

---

# 7.3 Expired QR Rule

Expired QR codes MUST:
fail backend validation.

---

# 8. QR Token Structure

---

# 8.1 Token Contents

QR contains:

| Field | Purpose |
|---|---|
| session_id | Identify session |
| token | Signed attendance token |
| expiry | Expiry timestamp |
| nonce | Replay prevention |

---

# 8.2 Example Payload

```json
{
  "sid": "session_uuid",
  "tok": "signed_token",
  "exp": 1748250030
}
```

---

# 8.3 QR Payload Constraints

Payload should remain:
compact and lightweight.

---

# 9. Faculty QR Module

---

# 9.1 Responsibilities

Faculty QR module must:
- generate rotating QR
- refresh automatically
- stop after session ends

---

# 9.2 Display Requirements

QR must remain:
- large
- easily scannable
- high contrast

---

# 9.3 QR Refresh Timing

Recommended:
refresh exactly every 30 seconds.

---

# 10. Student QR Scanner

---

# 10.1 Scanner Philosophy

Scanner opens ONLY when:
BLE attendance fails
OR
student selects QR mode.

---

# 10.2 Scanner Flow

```text
Open QR Scanner
      ↓
Request Camera Permission
      ↓
Scan QR
      ↓
Extract Token
      ↓
Close Scanner
      ↓
Submit Attendance
```

---

# 10.3 Camera Permission Handling

Handle:
- denied permission
- blocked permission
- unavailable camera

gracefully.

---

# 11. QR Attendance Integration

---

# 11.1 Attendance Payload

```json
{
  "attendance_token": "token",
  "attendance_method": "QR",
  "device_uuid": "device-id",
  "latitude": 18.5204,
  "longitude": 73.8567
}
```

---

# 11.2 Validation Pipeline

QR attendance uses SAME validation pipeline as BLE.

Includes:
- JWT validation
- device validation
- geofence validation
- duplicate prevention

---

# 12. QR Security Model

---

# 12.1 Screenshot Replay Protection

Protection achieved using:
- short expiry windows
- rotating tokens
- backend validation

---

# 12.2 QR Is Public

QR visibility is NOT secret.

Security depends on:
- signed tokens
- expiry validation
- backend validation

---

# 12.3 Expired QR Handling

Expired QR attempts MUST:
- fail attendance validation
- optionally log fraud attempt

---

# 13. QR Parser

---

# 13.1 Responsibilities

Extract:
- token
- session ID
- expiry timestamp

---

# 13.2 Invalid QR Handling

Reject:
- malformed QR
- expired QR
- non-APAS QR

---

# 14. React Native Hooks

---

# 14.1 useQrScanner Hook

Responsibilities:
- scanner lifecycle
- camera permission handling
- scan result processing

---

# 14.2 Required Hook State

```text
isScanning
scanResult
cameraPermission
scanError
```

---

# 15. QR State Management

Recommended:
Zustand

---

# 15.1 Required State

```text
activeQrToken
lastScanResult
scannerVisible
```

---

# 16. QR Error Handling

---

# 16.1 Common Errors

| Error | Handling |
|---|---|
| Camera denied | Request permission |
| QR invalid | Show retry |
| QR expired | Request fresh QR |
| Scanner timeout | Retry |

---

# 16.2 User-Friendly Messages

Example:

```text
QR expired. Please scan the latest code.
```

---

# 17. QR UI Requirements

---

# 17.1 Faculty QR Screen

Must display:
- large QR
- rotation countdown
- session status

---

# 17.2 Student QR Scanner Screen

Must display:
- camera preview
- scan guide
- loading states
- error states

---

# 18. Performance Targets

| Metric | Target |
|---|---|
| QR scan time | < 3 sec |
| QR refresh interval | 30 sec |
| Attendance completion | < 5 sec |

---

# 19. Battery Optimization

---

# 19.1 Camera Lifecycle

Camera should:
- close immediately after scan
- avoid background usage

---

# 19.2 Faculty Optimization

QR refresh only during:
active session.

---

# 20. Required Testing

---

# 20.1 QR Generation Tests

Test:
- rotation timing
- token refresh
- session expiry

---

# 20.2 QR Scanner Tests

Test:
- low-light scanning
- older phone cameras
- cracked screens
- different brightness levels

---

# 20.3 Replay Tests

Attempt:
- reuse screenshots
- delayed scans

Expected:
attendance rejection.

---

# 21. Recommended Build Order

```text
QR Generator
      ↓
QR Renderer
      ↓
QR Scanner
      ↓
Parser
      ↓
Attendance Integration
```

---

# 22. MVP Constraints

The MVP intentionally avoids:
- encrypted QR payloads
- offline QR validation
- multi-camera support

Reason:
maintain simplicity and reliability.

---

# 23. Future Enhancements

Potential future additions:
- animated QR
- anti-screenshot overlays
- encrypted payload compression

NOT required for MVP.

---

# 24. Final QR Philosophy

The APAS QR module is designed around:
- reliable attendance fallback
- rapid scanning
- replay-resistant token delivery
- low-end Android compatibility

The QR system intentionally prioritizes:
- classroom practicality
- operational reliability
- fast attendance flow
- deployment simplicity

over unnecessary QR complexity.
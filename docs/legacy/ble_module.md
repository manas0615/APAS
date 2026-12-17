# APAS — BLE Module Implementation Specification

Version: 1.0  
Project Name: APAS (Anti-Proxy Attendance System)  
Document Type: BLE Module Implementation  
Module Priority: CRITICAL  
Primary Stack: React Native + Expo + FastAPI

---

# 1. Introduction

This document defines the complete BLE attendance implementation for APAS.

BLE is the PRIMARY attendance transport mechanism.

Its responsibilities:
- broadcast rotating attendance tokens
- detect classroom proximity
- distribute attendance session tokens
- enable low-friction attendance flow
- support low-end Android devices

BLE DOES NOT independently validate attendance.

Final attendance trust depends on:
- JWT auth
- backend validation
- session validation
- device binding
- geofence checks

---

# 2. BLE Philosophy

The APAS BLE system follows these principles:

---

# 2.1 Lightweight Communication

BLE is used ONLY for:
- token broadcasting
- token discovery

NOT:
- streaming
- pairing
- persistent connections

---

# 2.2 Battery Efficient

Student devices:
- scan briefly
- stop immediately after success

Faculty devices:
- advertise only during active sessions

---

# 2.3 Android First

Primary optimization target:
Android devices.

Especially:
- low-end phones
- OEM-customized Android builds

---

# 2.4 Fast Classroom Attendance

BLE attendance flow target:
under 5 seconds.

---

# 2.5 No Pairing

The system must NEVER require:
- Bluetooth pairing
- manual connections
- persistent BLE sessions

---

# 3. BLE Architecture Overview

---

# 3.1 High-Level Flow

```text
Faculty Starts Session
        ↓
Backend Generates Token
        ↓
Faculty App Broadcasts BLE Packet
        ↓
Student App Scans Nearby BLE
        ↓
Student Retrieves Token
        ↓
Attendance API Request Sent
        ↓
Attendance Validated
```

---

# 4. BLE Roles

---

# 4.1 Faculty Device

Faculty device acts as:
BLE Advertiser.

Responsibilities:
- broadcast rotating tokens
- rotate BLE packets
- stop broadcast after session ends

---

# 4.2 Student Device

Student device acts as:
BLE Scanner.

Responsibilities:
- scan nearby BLE broadcasts
- retrieve attendance token
- stop scan after success

---

# 5. Recommended Libraries

---

# 5.1 Primary BLE Library

Use:

```text
react-native-ble-plx
```

---

# 5.2 Why react-native-ble-plx

Benefits:
- mature ecosystem
- stable Android support
- performant scanning
- flexible BLE APIs

---

# 5.3 QR Library

Fallback QR stack:

```text
expo-camera
```

---

# 6. Mobile Folder Structure

```text
mobile/
│
├── src/
│   ├── services/ble/
│   │   ├── bleScanner.ts
│   │   ├── bleBroadcaster.ts
│   │   ├── blePermissions.ts
│   │   └── bleParser.ts
│   │
│   ├── hooks/
│   │   ├── useBleScanner.ts
│   │   └── useBleBroadcast.ts
│   │
│   ├── screens/
│   │   └── attendance/
│   │
│   └── store/
```

---

# 7. BLE Advertisement Architecture

---

# 7.1 Faculty Broadcast Lifecycle

```text
Start Session
      ↓
Generate Rotating Token
      ↓
Start BLE Advertisement
      ↓
Rotate Every 30 Seconds
      ↓
Stop On Session End
```

---

# 7.2 Advertisement Payload

Payload contains:

| Field | Purpose |
|---|---|
| session_id | Identify lecture |
| token | Attendance token |
| expiry | Token expiry |
| nonce | Replay prevention |

---

# 7.3 Example BLE Payload

```json
{
  "sid": "session_uuid",
  "tok": "signed_token",
  "exp": 1748250030
}
```

---

# 7.4 Payload Size Constraints

BLE payload should remain:
under 200 bytes.

---

# 8. Token Rotation System

---

# 8.1 Rotation Interval

Rotate tokens every:
30 seconds.

---

# 8.2 Rotation Flow

```text
Old Token Expires
        ↓
Generate New Token
        ↓
Update BLE Broadcast
        ↓
Invalidate Old Token
```

---

# 8.3 Expired Token Rules

Expired tokens MUST:
fail backend validation.

---

# 9. Student BLE Scanner Architecture

---

# 9.1 Scan Philosophy

Scan ONLY when:
student taps:
"Mark Attendance"

Avoid:
continuous scanning.

---

# 9.2 Scan Lifecycle

```text
Open Attendance Screen
        ↓
Request BLE Permissions
        ↓
Start Scan
        ↓
Detect APAS Broadcast
        ↓
Extract Token
        ↓
Stop Scan
        ↓
Submit Attendance
```

---

# 9.3 Scan Timeout

Recommended:
5–10 seconds maximum.

---

# 9.4 Strongest Signal Preference

Optional:
prioritize strongest nearby signal.

---

# 10. BLE Permissions

---

# 10.1 Android Permissions

Required permissions:

```text
BLUETOOTH_SCAN
BLUETOOTH_CONNECT
BLUETOOTH_ADVERTISE
ACCESS_FINE_LOCATION
```

Depending on Android version.

---

# 10.2 Permission Flow

Permissions requested:
contextually during attendance.

Avoid:
permission spam.

---

# 11. BLE Packet Parsing

---

# 11.1 Parsing Responsibilities

Extract:
- token
- expiry
- session ID

---

# 11.2 Invalid Packets

Ignore:
- malformed packets
- expired packets
- non-APAS broadcasts

---

# 12. BLE Security Model

---

# 12.1 BLE Is Public

BLE advertisements are:
NOT secret.

Security depends on:
- signed tokens
- expiry validation
- backend validation

---

# 12.2 Replay Protection

Replay prevention uses:
- token rotation
- expiry validation
- nonce validation
- duplicate prevention

---

# 12.3 BLE Spoofing Awareness

Potential attacks:
- rebroadcast packets
- recorded advertisements

Mitigation:
short-lived tokens.

---

# 13. Faculty BLE Broadcast Module

---

# 13.1 Responsibilities

Faculty BLE service must:
- start advertising
- rotate tokens
- stop advertising
- handle failures gracefully

---

# 13.2 Broadcast Constraints

Broadcast ONLY during:
active attendance session.

---

# 13.3 Failure Handling

If broadcast fails:
show faculty error state.

Fallback:
QR attendance.

---

# 14. Student BLE Scanner Module

---

# 14.1 Responsibilities

Student BLE scanner must:
- scan nearby devices
- detect APAS packets
- extract token
- stop scanning after success

---

# 14.2 Scan Cleanup

Always cleanup:
- subscriptions
- listeners
- scans

to avoid:
battery drain.

---

# 15. React Native Hooks

---

# 15.1 useBleScanner Hook

Responsibilities:
- manage scan lifecycle
- handle BLE state
- expose scan status

---

# 15.2 useBleBroadcast Hook

Responsibilities:
- manage faculty broadcasting
- rotate BLE packets
- stop broadcasting safely

---

# 16. BLE State Management

---

# 16.1 Required BLE State

```text
isScanning
scanError
isBroadcasting
detectedToken
bleAvailable
```

---

# 16.2 Recommended Store

Use:
Zustand

---

# 17. Attendance Integration

---

# 17.1 BLE → Attendance Flow

```text
BLE Token Retrieved
        ↓
Location Retrieved
        ↓
Attendance API Called
        ↓
Backend Validation
```

---

# 17.2 Required Attendance Payload

```json
{
  "attendance_token": "token",
  "attendance_method": "BLE",
  "device_uuid": "device-id",
  "latitude": 18.5204,
  "longitude": 73.8567
}
```

---

# 18. BLE Error Handling

---

# 18.1 Common BLE Errors

| Error | Handling |
|---|---|
| Bluetooth disabled | Prompt enable |
| Permission denied | Request permissions |
| Scan timeout | Retry or QR fallback |
| No devices found | QR fallback |

---

# 18.2 User-Friendly Messages

Example:

```text
No attendance signal found. Try QR attendance.
```

---

# 19. QR Fallback Integration

---

# 19.1 QR Trigger Conditions

Fallback to QR if:
- BLE unavailable
- scan timeout
- permissions denied

---

# 19.2 QR Fallback Flow

```text
BLE Failure
     ↓
Open QR Scanner
     ↓
Retrieve Token
     ↓
Submit Attendance
```

---

# 20. Battery Optimization

---

# 20.1 Student Optimization

Student app:
- scans briefly
- stops after success
- avoids background BLE

---

# 20.2 Faculty Optimization

Faculty broadcasts:
only during session.

---

# 20.3 Avoid Background Services

Do NOT use:
persistent BLE background services.

---

# 21. Android OEM Issues

---

# 21.1 Problematic OEMs

Test heavily on:
- Xiaomi
- Vivo
- Oppo
- Realme

---

# 21.2 Common OEM Problems

Possible issues:
- killed BLE scans
- delayed advertisements
- permission inconsistencies

---

# 21.3 Mitigation

Keep BLE flows:
short-lived and foreground-only.

---

# 22. Performance Targets

| Metric | Target |
|---|---|
| BLE discovery | < 5 sec |
| Attendance completion | < 5 sec |
| Token rotation | 30 sec |
| Scan timeout | 10 sec max |

---

# 23. Required Testing

---

# 23.1 Faculty Broadcast Tests

Test:
- advertisement start
- rotation timing
- advertisement stop

---

# 23.2 Student Scan Tests

Test:
- scan discovery
- token extraction
- scan cleanup

---

# 23.3 Real Device Testing

MANDATORY.

Especially:
- low-end Android phones
- OEM devices

---

# 24. Recommended Build Order

```text
Permissions
    ↓
BLE Scanner
    ↓
BLE Broadcaster
    ↓
Token Rotation
    ↓
Attendance Integration
    ↓
QR Fallback
```

---

# 25. MVP Constraints

The MVP intentionally avoids:
- BLE pairing
- indoor positioning
- triangulation
- continuous tracking

Reason:
maximize reliability.

---

# 26. Future Enhancements

Potential future additions:
- BLE beacon hardware
- RSSI filtering
- indoor classroom precision
- background optimization

NOT required for MVP.

---

# 27. Final BLE Philosophy

The APAS BLE module is designed around:
- lightweight proximity validation
- rapid attendance flow
- low-end Android compatibility
- replay-resistant token transport
- battery efficiency

The BLE system intentionally prioritizes:
- reliability
- classroom practicality
- operational simplicity
- stable attendance behavior

over unnecessary Bluetooth complexity.
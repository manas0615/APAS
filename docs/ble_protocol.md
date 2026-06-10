# APAS — BLE Protocol Architecture

Version: 1.0  
Project Name: APAS (Anti-Proxy Attendance System)  
Document Type: BLE Protocol Design  
Core Module: Bluetooth Low Energy Attendance Protocol

---

# 1. Introduction

This document defines the complete BLE (Bluetooth Low Energy) architecture used by APAS.

BLE is used for:
- proximity-aware attendance validation
- lightweight attendance token broadcasting
- classroom presence verification

The BLE system is intentionally designed to:
- remain lightweight
- support low-end Android devices
- minimize battery usage
- avoid persistent Bluetooth connections
- avoid complex pairing flows

BLE acts as:
> a proximity validation layer

NOT as a standalone security mechanism.

Final attendance trust always depends on:
- backend validation
- signed tokens
- session validation
- device binding
- geofence validation

---

# 2. BLE Design Philosophy

The BLE architecture follows five core principles:

---

# 2.1 Lightweight Communication

BLE packets must remain:
- tiny
- fast
- low-power

Avoid:
- large payloads
- streaming
- persistent communication

---

# 2.2 No Device Pairing

The system must NEVER require:
- Bluetooth pairing
- device bonding
- manual Bluetooth connections

Reason:
pairing destroys classroom scalability.

---

# 2.3 Short-Lived Tokens

BLE broadcasts carry:
- rapidly rotating
- cryptographically signed
- short-lived attendance tokens

Purpose:
prevent replay attacks.

---

# 2.4 Low Battery Usage

Student devices:
- scan briefly
- stop scanning immediately after attendance

Faculty devices:
- broadcast only during active sessions

---

# 2.5 BLE is NOT Trusted Alone

BLE alone does NOT validate attendance.

Final validation requires:
- JWT auth
- device binding
- geofence validation
- token verification

---

# 3. BLE Architecture Overview

---

# 3.1 High-Level BLE Flow

```text
Faculty Starts Attendance Session
            ↓
Backend Generates Signed Token
            ↓
Faculty App Broadcasts BLE Packet
            ↓
Student App Scans Nearby BLE
            ↓
Student Receives Token
            ↓
Student Sends Attendance Request
            ↓
Backend Validates Request
            ↓
Attendance Marked
```

---

# 4. BLE Roles

---

# 4.1 Faculty Device Role

Faculty device acts as:
BLE Broadcaster / Advertiser

Responsibilities:
- advertise session token
- rotate BLE identifiers
- stop broadcasting after expiry

---

# 4.2 Student Device Role

Student device acts as:
BLE Scanner

Responsibilities:
- scan nearby BLE broadcasts
- retrieve attendance token
- submit attendance request

---

# 5. BLE Operational Constraints

---

# 5.1 Supported Platforms

Primary target:
Android

---

# 5.2 Minimum Requirements

Devices must support:
- Bluetooth Low Energy (BLE)
- Android 9+
- Nearby Device permissions

---

# 5.3 BLE Session Duration

BLE broadcast active ONLY during attendance session.

Default:
15 minutes.

---

# 6. BLE Broadcasting Architecture

---

# 6.1 BLE Advertisement Philosophy

Faculty app broadcasts:
lightweight advertisement packets.

No active BLE connection established.

---

# 6.2 Advertisement Packet Requirements

BLE packets must contain:
- signed attendance token
- session identifier
- expiry metadata

Packet size must remain minimal.

---

# 6.3 Broadcast Interval

Recommended:
100–300 ms advertising interval.

Tradeoff:
- faster detection
- moderate battery usage

---

# 6.4 Broadcast Lifetime

Broadcast active ONLY while:
attendance session is active.

---

# 6.5 BLE Service UUID

Custom APAS BLE Service UUID required.

Example:

```text
APAS Attendance Service UUID
```

Actual UUID generated during implementation.

---

# 7. BLE Packet Structure

---

# 7.1 Packet Design Goals

Packets must be:
- compact
- secure
- rapidly rotatable
- replay-resistant

---

# 7.2 Packet Components

| Component | Purpose |
|---|---|
| Session ID | Identify lecture session |
| Token | Signed attendance token |
| Expiry Timestamp | Prevent replay |
| Rotating UUID | Anti-replay protection |

---

# 7.3 Example Packet Structure

```json
{
  "sid": "session_uuid",
  "exp": 1748250030,
  "tok": "signed_token"
}
```

---

# 7.4 Packet Size Constraints

BLE payload should ideally remain:
< 200 bytes

---

# 8. Token Rotation System

---

# 8.1 Purpose

Prevent:
- replay attacks
- packet reuse
- screenshot sharing
- recorded broadcast reuse

---

# 8.2 Rotation Interval

Tokens rotate every:
30 seconds

---

# 8.3 Rotation Workflow

```text
Current Token Expires
         ↓
New Token Generated
         ↓
New BLE Broadcast Starts
         ↓
Old Token Invalidated
```

---

# 8.4 Expired Token Handling

Expired tokens must:
- fail backend validation
- generate fraud log if reused

---

# 9. Student BLE Scanning Architecture

---

# 9.1 Scan Philosophy

Student app scans ONLY when:
student taps:
"Mark Attendance"

Avoid:
continuous background scanning.

---

# 9.2 Scan Duration

Recommended:
5–10 seconds max.

---

# 9.3 Scan Workflow

```text
Student Opens Attendance Screen
            ↓
BLE Scan Starts
            ↓
Nearby APAS Broadcast Detected
            ↓
Token Retrieved
            ↓
BLE Scan Stops
            ↓
Attendance Request Sent
```

---

# 9.4 Scan Prioritization

Student app should:
- prioritize strongest nearby signal
- ignore expired packets
- ignore malformed packets

---

# 10. Signal Strength Considerations

---

# 10.1 RSSI Awareness

Optional future enhancement:
RSSI filtering.

Potential use:
- classroom-level proximity approximation

NOT required for MVP.

---

# 10.2 Current MVP Philosophy

MVP validates:
- token authenticity
- proximity existence

NOT precise indoor location.

---

# 11. BLE Security Architecture

---

# 11.1 BLE Trust Model

BLE packets are NOT trusted by themselves.

Server-side validation remains mandatory.

---

# 11.2 Replay Protection

Replay prevention achieved through:
- token rotation
- expiry validation
- session validation
- duplicate prevention

---

# 11.3 BLE Spoof Awareness

Potential risks:
- packet recording
- rebroadcast attempts

Mitigation:
- short expiry windows
- cryptographic signing
- session timing validation

---

# 11.4 BLE Sniffing Awareness

BLE advertisements are public by nature.

Security depends on:
- signed tokens
- expiry windows
- backend verification

NOT secrecy.

---

# 12. QR Fallback Integration

---

# 12.1 QR Purpose

QR acts as:
fallback attendance method.

Used when:
- BLE unavailable
- permission issues
- unsupported devices

---

# 12.2 BLE Failure Flow

```text
BLE Scan Fails
       ↓
QR Scanner Opens
       ↓
QR Token Retrieved
       ↓
Attendance Request Sent
```

---

# 13. Battery Optimization

---

# 13.1 Student Battery Strategy

Students:
- scan briefly
- stop scanning after attendance
- avoid background BLE

---

# 13.2 Faculty Battery Strategy

Faculty broadcasts only during:
active attendance sessions.

---

# 13.3 Avoided Features

The system intentionally avoids:
- persistent BLE connections
- continuous tracking
- background attendance detection

---

# 14. Android BLE Considerations

---

# 14.1 Android Permissions

Required permissions may include:
- BLUETOOTH_SCAN
- BLUETOOTH_ADVERTISE
- BLUETOOTH_CONNECT
- ACCESS_FINE_LOCATION

depending on Android version.

---

# 14.2 Android Version Differences

BLE behavior varies significantly across:
- Android 10
- Android 11
- Android 12+
- Android 13+

Testing required across devices.

---

# 14.3 OEM Restrictions

Certain OEMs aggressively kill:
- BLE scans
- background tasks

Examples:
- Xiaomi
- Vivo
- Oppo
- Realme

System should minimize background dependency.

---

# 15. iOS Considerations

---

# 15.1 iOS Priority

iOS support is secondary for MVP.

Primary focus:
Android reliability.

---

# 15.2 iOS BLE Restrictions

iOS imposes:
- tighter BLE restrictions
- stronger background limitations

Future optimization may be required.

---

# 16. BLE Failure Handling

---

# 16.1 BLE Disabled

Prompt user:
"Please enable Bluetooth."

---

# 16.2 No Broadcast Found

Fallback:
QR attendance.

---

# 16.3 Expired Packet

Ignore silently or request new scan.

---

# 16.4 Permission Denied

Prompt:
Bluetooth permissions required.

---

# 17. Attendance Reliability Strategy

The system prioritizes:
reliable attendance over aggressive BLE automation.

Therefore:
- manual attendance trigger required
- no silent auto-attendance
- explicit user interaction preferred

---

# 18. Offline Constraints

BLE does NOT validate attendance offline.

Internet still required for:
- token validation
- attendance recording
- fraud detection

Temporary retry queue allowed for:
short-term network instability.

---

# 19. Recommended React Native Libraries

Primary library:

```text
react-native-ble-plx
```

Reason:
- mature
- performant
- stable
- widely used

---

# 20. Recommended BLE Architecture in React Native

---

# 20.1 Faculty App

Faculty app responsibilities:
- start advertising
- rotate tokens
- stop advertising

---

# 20.2 Student App

Student app responsibilities:
- scan advertisements
- filter APAS packets
- retrieve token
- stop scanning after success

---

# 21. Performance Requirements

---

# 21.1 BLE Discovery Speed

Target:
< 5 seconds

---

# 21.2 Attendance Completion

Target:
< 5 seconds total

---

# 21.3 Packet Rotation Accuracy

Rotation interval tolerance:
± 1 second

---

# 22. Security Constraints

BLE architecture intentionally avoids:
- BLE pairing
- persistent sessions
- device trust assumptions

Security always depends on:
server-side validation.

---

# 23. Future BLE Enhancements

Potential future additions:
- classroom BLE beacon hardware
- RSSI-based validation
- multi-broadcast redundancy
- hardware-backed BLE identity

NOT required for MVP.

---

# 24. Final BLE Philosophy

The APAS BLE system is designed around:
- lightweight operation
- proximity awareness
- rapid attendance flow
- low-end device compatibility
- replay-resistant token distribution

The BLE architecture intentionally prioritizes:
- simplicity
- reliability
- battery efficiency
- operational practicality

over unnecessary Bluetooth complexity.
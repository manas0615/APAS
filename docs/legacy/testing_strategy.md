# APAS — Testing Strategy Document

Version: 1.0  
Project Name: APAS (Anti-Proxy Attendance System)  
Document Type: QA & Testing Strategy  
Primary Goal: Reliable Classroom Attendance Validation

---

# 1. Introduction

This document defines the complete testing strategy for APAS.

The testing system is designed to validate:
- attendance reliability
- BLE stability
- QR fallback behavior
- backend validation correctness
- fraud prevention
- low-end device compatibility
- deployment readiness

Testing is CRITICAL because APAS operates in:
- realtime classroom environments
- unstable mobile ecosystems
- low-end Android devices
- high-concurrency attendance windows

---

# 2. Testing Philosophy

The APAS testing strategy follows these principles:

---

# 2.1 Reliability Over Perfection

The system should:
- fail gracefully
- recover reliably
- remain operational

even under imperfect conditions.

---

# 2.2 Real Device Testing First

BLE and QR behavior must be validated on:
REAL physical devices.

Emulators are insufficient.

---

# 2.3 Test Critical Flows First

Priority order:
1. attendance validation
2. BLE scanning
3. duplicate prevention
4. QR fallback
5. deployment stability

---

# 2.4 Security Validation Is Mandatory

Every attendance request must be tested against:
- replay attempts
- duplicate attempts
- expired tokens
- unauthorized devices

---

# 2.5 Low-End Device Reliability

Testing MUST include:
- budget Android phones
- aggressive OEM battery optimizations
- unstable networks

---

# 3. Testing Categories

| Category | Purpose |
|---|---|
| Unit Testing | Isolated logic validation |
| Integration Testing | Module interaction validation |
| API Testing | Backend contract testing |
| BLE Testing | Bluetooth behavior validation |
| Mobile UI Testing | User workflow validation |
| Security Testing | Fraud prevention validation |
| Load Testing | Concurrent attendance validation |
| Device Testing | Real hardware compatibility |

---

# 4. Backend Testing Strategy

---

# 4.1 Backend Testing Goals

Validate:
- auth flow
- attendance validation
- token rotation
- duplicate prevention
- fraud logging
- DB integrity

---

# 4.2 Recommended Backend Testing Stack

| Tool | Purpose |
|---|---|
| Pytest | Unit/integration testing |
| HTTPX | API testing |
| TestContainers | DB testing |
| Faker | Test data generation |

---

# 4.3 Required Backend Test Areas

| Area | Priority |
|---|---|
| JWT validation | Critical |
| Attendance validation | Critical |
| Token expiry | Critical |
| Fraud logging | Critical |
| Geofence validation | High |
| Session lifecycle | High |

---

# 5. Authentication Testing

---

# 5.1 Student Login Tests

Validate:
- valid login
- invalid credentials
- disabled account
- expired tokens
- refresh token flow

---

# 5.2 Faculty Login Tests

Validate:
- valid faculty login
- unauthorized access
- JWT middleware

---

# 5.3 Device Binding Tests

Validate:
- first device registration
- unauthorized device rejection
- device mismatch handling

---

# 6. Attendance Engine Testing

---

# 6.1 Core Validation Pipeline Tests

Test ALL validation stages:

```text
JWT Validation
    ↓
Device Validation
    ↓
Session Validation
    ↓
Token Validation
    ↓
Expiry Validation
    ↓
Geofence Validation
    ↓
Duplicate Prevention
```

---

# 6.2 Duplicate Attendance Testing

Test:
- same student twice
- simultaneous duplicate requests
- replay attempts

Expected:
second attendance rejected.

---

# 6.3 Token Expiry Testing

Test:
- expired BLE tokens
- expired QR tokens
- delayed attendance requests

Expected:
attendance rejected.

---

# 6.4 Session Expiry Testing

Test:
- attendance after session end
- token usage after closure

Expected:
session invalidation enforced.

---

# 7. BLE Testing Strategy

---

# 7.1 BLE Testing Philosophy

BLE testing MUST occur on:
physical Android devices.

---

# 7.2 BLE Device Matrix

Test on:
- Samsung
- Xiaomi
- Realme
- Vivo
- Oppo

Minimum:
3–5 real devices.

---

# 7.3 BLE Broadcast Tests

Validate:
- broadcast starts correctly
- token rotation works
- advertisement stops after session end

---

# 7.4 BLE Scan Tests

Validate:
- student detects faculty broadcast
- detection speed acceptable
- malformed packets ignored

---

# 7.5 BLE Timeout Tests

Validate:
- timeout handling
- retry behavior
- graceful failure

---

# 7.6 BLE Rotation Tests

Validate:
- rotating UUID changes
- old packets rejected
- replay attempts fail

---

# 7.7 BLE Battery Tests

Measure:
- scan battery impact
- broadcast battery impact

Target:
minimal battery drain.

---

# 8. QR Testing Strategy

---

# 8.1 QR Scan Tests

Validate:
- QR detection speed
- low-light scanning
- older phone cameras

---

# 8.2 QR Rotation Tests

Validate:
- QR updates every 30 seconds
- expired QR rejected

---

# 8.3 Screenshot Replay Tests

Attempt:
- reuse old screenshots
- delayed scanning

Expected:
attendance rejection.

---

# 9. Mobile UI Testing

---

# 9.1 Student Flow Testing

Validate:

```text
Login
    ↓
BLE Attendance
    ↓
QR Fallback
    ↓
Attendance History
```

---

# 9.2 Faculty Flow Testing

Validate:

```text
Login
    ↓
Session Start
    ↓
BLE Broadcast
    ↓
Live Count
    ↓
Session End
```

---

# 9.3 Error UI Testing

Validate:
- BLE disabled
- GPS disabled
- weak internet
- expired session

---

# 10. Security Testing

---

# 10.1 Replay Attack Tests

Attempt:
- reuse old tokens
- reuse old QR screenshots
- rebroadcast old BLE packets

Expected:
rejection.

---

# 10.2 Device Spoof Tests

Attempt:
- login from another device
- submit unauthorized attendance

Expected:
device mismatch rejection.

---

# 10.3 JWT Security Tests

Validate:
- invalid JWT rejection
- expired JWT rejection
- tampered JWT rejection

---

# 10.4 Geofence Tests

Attempt:
- attendance outside campus
- fake coordinates

Expected:
rejection.

---

# 11. Load Testing

---

# 11.1 Classroom Simulation

Simulate:
- 50–100 concurrent attendance submissions

---

# 11.2 Stress Testing Goals

Validate:
- API stability
- DB stability
- attendance latency

---

# 11.3 Performance Targets

| Metric | Target |
|---|---|
| Attendance completion | < 5 sec |
| API response | < 500 ms |
| BLE discovery | < 5 sec |

---

# 12. Network Failure Testing

---

# 12.1 Weak Internet Tests

Validate:
- retry behavior
- queued attendance requests

---

# 12.2 Temporary Disconnect Tests

Test:
- mobile data switching
- WiFi disconnects

Expected:
graceful recovery.

---

# 13. Low-End Device Testing

---

# 13.1 Required Device Class

Minimum testing on:
- 3 GB RAM phones
- low-end CPUs
- Android 9+

---

# 13.2 OEM Restriction Testing

Critical OEMs:
- Xiaomi
- Vivo
- Oppo
- Realme

---

# 13.3 Performance Metrics

Measure:
- app startup time
- BLE detection speed
- memory usage
- battery usage

---

# 14. Database Testing

---

# 14.1 Attendance Integrity Tests

Validate:
- duplicate prevention
- transaction consistency
- immutable logs

---

# 14.2 Migration Tests

Validate:
- schema migrations
- rollback safety

---

# 15. WebSocket Testing

---

# 15.1 Live Attendance Count

Validate:
- realtime updates
- reconnect handling
- session cleanup

---

# 15.2 Connection Failure Tests

Simulate:
- websocket disconnects
- network interruptions

---

# 16. Deployment Testing

---

# 16.1 Production Environment Tests

Validate:
- Railway deployment
- PostgreSQL connectivity
- HTTPS
- environment variables

---

# 16.2 APK Testing

Validate:
- installation
- permissions
- BLE functionality
- QR functionality

---

# 17. Regression Testing

After every major feature:
retest:
- attendance marking
- login
- BLE scan
- QR fallback

---

# 18. Automated Testing Scope

---

# 18.1 Recommended Automation

Automate:
- backend API tests
- JWT tests
- attendance validation
- duplicate prevention

---

# 18.2 Manual Testing Areas

Manual testing required for:
- BLE
- QR
- UX
- classroom simulations

---

# 19. Recommended Testing Workflow

---

# Step 1

Unit test backend.

---

# Step 2

API integration testing.

---

# Step 3

Mobile integration testing.

---

# Step 4

BLE testing on devices.

---

# Step 5

Full classroom simulation.

---

# Step 6

Deployment testing.

---

# 20. Common Failure Risks

---

# 20.1 BLE Inconsistency

Most likely issue.

Mitigation:
- QR fallback
- retry logic

---

# 20.2 OEM Restrictions

Battery optimization may:
- stop BLE
- delay scans

---

# 20.3 Token Timing Bugs

Mitigation:
strict backend timestamp validation.

---

# 20.4 Duplicate Race Conditions

Mitigation:
DB unique constraints.

---

# 21. Recommended QA Checklist

---

# Backend Checklist

| Check | Required |
|---|---|
| JWT validation | Yes |
| Token expiry | Yes |
| Duplicate prevention | Yes |
| Fraud logs | Yes |
| Geofence validation | Yes |

---

# Mobile Checklist

| Check | Required |
|---|---|
| BLE scan | Yes |
| QR scan | Yes |
| GPS permission flow | Yes |
| Error handling | Yes |
| Low-end testing | Yes |

---

# 22. MVP Testing Scope Discipline

DO NOT waste sprint time testing:
- animations
- advanced UI polish
- non-essential visual details

Focus on:
attendance reliability.

---

# 23. Recommended Demo Validation

Before demo:

Validate:
- BLE attendance
- QR fallback
- fraud rejection
- duplicate prevention
- session expiry

live on real devices.

---

# 24. Final Testing Philosophy

The APAS testing strategy is designed around:
- operational reliability
- classroom realism
- low-end Android compatibility
- security validation
- deployment stability

The testing process intentionally prioritizes:
- attendance correctness
- BLE reliability
- fraud prevention
- real-world usability

over unnecessary enterprise QA complexity.
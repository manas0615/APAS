# APAS — Product Requirements Document (PRD)

Version: 1.0  
Project Name: APAS (Anti-Proxy Attendance System)  
Document Type: Product Requirements Document  
Architecture: BLE + Dynamic QR Hybrid Attendance System

---

# 1. Product Overview

APAS is a mobile-first attendance platform designed for colleges and educational institutions to eliminate proxy attendance through a hybrid BLE + Dynamic QR architecture.

The system combines:
- Bluetooth Low Energy proximity validation
- Rotating cryptographic QR tokens
- Time-window restrictions
- Device-bound authentication
- Geofence verification
- Real-time attendance logging

to create a secure yet lightweight attendance workflow optimized for low-end Android devices.

---

# 2. Product Goals

## 2.1 Primary Goals

### Eliminate Proxy Attendance
Prevent:
- QR sharing
- replay attacks
- duplicate attendance
- account sharing
- remote attendance

---

### Reduce Faculty Workload
Replace:
- paper registers
- manual roll calls
- spreadsheet attendance management

with:
- one-tap attendance sessions
- automated logging
- exportable reports

---

### Improve Attendance Transparency
Provide students:
- live attendance percentages
- shortage alerts
- subject-wise breakdown
- attendance history

---

### Build Deployment-Ready Infrastructure
The system must:
- scale to multiple classrooms
- support hundreds of concurrent students
- work on low-end devices
- function on unstable networks

---

# 3. Stakeholders

| Stakeholder | Role |
|---|---|
| Students | Mark attendance |
| Faculty | Conduct attendance sessions |
| Department Admin | Monitor attendance |
| Institution | Maintain attendance integrity |
| Developers | Build and maintain platform |

---

# 4. User Roles

---

# 4.1 Student Role

Students can:
- login
- mark attendance
- scan BLE sessions
- scan QR fallback
- view attendance history
- view attendance percentage
- receive shortage alerts

Students cannot:
- modify attendance
- create sessions
- edit subjects
- access fraud logs

---

# 4.2 Faculty Role

Faculty can:
- create attendance sessions
- broadcast BLE tokens
- display QR tokens
- monitor live attendance count
- manually override attendance
- export reports

Faculty cannot:
- modify institutional settings
- modify student accounts globally

---

# 4.3 Admin Role

Admins can:
- manage users
- manage subjects
- manage timetables
- view fraud logs
- generate reports
- configure geofences
- configure attendance windows

---

# 5. Functional Requirements

---

# 5.1 Authentication System

## Description
Users authenticate using institution credentials.

---

## Requirements

### Student Login
- PRN / Roll Number
- Password

### Faculty Login
- Faculty ID
- Password

### JWT Authentication
Backend must issue:
- access token
- refresh token

### Session Persistence
User remains logged in securely.

### Logout
Invalidates local session.

---

# 5.2 Device Binding

## Description
Each student account is associated with a primary device.

---

## Requirements

### First Login
Device fingerprint is registered.

### Subsequent Login
Backend validates:
- device ID
- OS signature
- app instance identity

### Unauthorized Device
Triggers:
- re-verification
- optional admin review

---

# 5.3 Attendance Session Creation

## Description
Faculty starts a lecture attendance session.

---

## Workflow

1. Faculty selects:
   - subject
   - class
   - division
2. Faculty taps:
   - "Start Attendance"
3. Backend creates:
   - attendance session
   - signed attendance token
4. Faculty app:
   - starts BLE broadcast
   - displays rotating QR

---

## Constraints

### Session Duration
Default:
15 minutes

### Token Rotation
Every:
30 seconds

### Duplicate Session Prevention
Only one active session per:
- subject
- division
- timetable slot

---

# 5.4 BLE Attendance System

## Description
Teacher device broadcasts rotating BLE tokens.

Students nearby can receive tokens.

---

## Requirements

### BLE Broadcast
Faculty app broadcasts:
- encrypted token
- rotating UUID
- session metadata

### BLE Scan
Student app scans nearby broadcasts.

### Scan Timeout
Student scan duration:
5–10 seconds

### BLE Fallback
If BLE unavailable:
- QR fallback available

---

# 5.5 Dynamic QR System

## Description
Faculty app displays rotating QR code.

Acts as fallback attendance method.

---

## Requirements

### QR Rotation
Every:
30 seconds

### QR Payload
Contains:
- session ID
- timestamp
- signed token
- expiry time

### QR Expiry
Expired QR codes rejected immediately.

---

# 5.6 Attendance Validation

## Description
Backend validates all attendance requests.

---

## Validation Pipeline

### Step 1
Validate JWT token.

### Step 2
Validate attendance session.

### Step 3
Validate token signature.

### Step 4
Validate token expiry.

### Step 5
Validate timetable slot.

### Step 6
Validate geofence.

### Step 7
Validate device identity.

### Step 8
Check duplicate attendance.

### Step 9
Record attendance.

---

# 5.7 Geofence Validation

## Description
Attendance allowed only inside approved campus boundaries.

---

## Requirements

### Location Fetch
Student app fetches:
- latitude
- longitude

ONLY during attendance marking.

### Validation
Backend validates coordinates against:
- campus polygon
- classroom radius

### Outside Geofence
Attendance rejected.

---

# 5.8 Attendance Logging

## Description
All attendance events must be logged.

---

## Logged Data

### Successful Attendance
- student ID
- subject
- timestamp
- GPS coordinates
- device ID
- validation method

### Failed Attendance
- rejection reason
- timestamp
- device ID
- GPS coordinates

---

# 5.9 Fraud Logging

## Description
Suspicious attempts must be tracked.

---

## Fraud Cases

### Duplicate Attendance Attempt
Same student attempts twice.

### Expired Token
Old QR/BLE token used.

### Invalid Geofence
Attendance outside campus.

### Device Mismatch
Attendance from unknown device.

### Replay Attempt
Reused token detected.

---

# 5.10 Attendance Dashboard

## Student Dashboard Features

### Attendance Percentage
Subject-wise breakdown.

### Attendance History
Lecture-wise attendance records.

### Shortage Warnings
Warnings at:
- 80%
- 75%

### Recovery Estimation
Projected lectures needed.

---

# 5.11 Faculty Dashboard

## Features

### Live Attendance Count
Real-time updates.

### Session History
Past attendance sessions.

### Export Reports
CSV / Excel.

### Manual Override
Faculty may manually:
- add attendance
- remove attendance

Overrides must be logged.

---

# 5.12 Admin Dashboard

## Features

### User Management
- students
- faculty

### Subject Management
- subjects
- divisions
- semesters

### Fraud Monitoring
View suspicious attempts.

### Attendance Analytics
Generate institutional reports.

---

# 6. Non-Functional Requirements

---

# 6.1 Performance Requirements

## Attendance Speed
Target:
< 5 seconds

---

## API Response Time
Target:
< 500 ms average

---

## BLE Scan Time
Target:
< 10 seconds

---

# 6.2 Reliability Requirements

## System Uptime
Target:
99% during lecture hours

---

## Offline Resilience
Temporary request queueing allowed.

---

# 6.3 Security Requirements

## Cryptographic Signing
All attendance tokens signed.

---

## Replay Prevention
Expired tokens rejected.

---

## Secure Authentication
JWT-based auth required.

---

## Device Validation
Attendance tied to registered device.

---

# 6.4 Compatibility Requirements

## Primary Platform
Android

---

## Minimum Version
Android 9+

---

## Low-End Device Support
Must support:
- 3 GB RAM devices
- weak CPUs
- unstable internet

---

# 6.5 Scalability Requirements

Initial target:
- single department

Future target:
- multi-college deployment

---

# 7. User Flows

---

# 7.1 Student Attendance Flow

1. Student opens app
2. Student taps:
   - "Mark Attendance"
3. App scans BLE broadcasts
4. If BLE unavailable:
   - QR scanner opens
5. App receives token
6. App fetches location
7. Attendance request sent
8. Backend validates request
9. Attendance marked
10. Success confirmation shown

---

# 7.2 Faculty Attendance Flow

1. Faculty opens app
2. Faculty selects subject
3. Faculty taps:
   - "Start Attendance"
4. BLE broadcast begins
5. QR displayed
6. Live count updates
7. Faculty closes session

---

# 7.3 Admin Flow

1. Admin logs in
2. Admin monitors:
   - attendance
   - fraud logs
   - reports
3. Admin exports reports

---

# 8. Edge Cases

---

# 8.1 BLE Failure
Fallback:
QR scanning.

---

# 8.2 Weak Internet
Attendance request queued temporarily.

---

# 8.3 GPS Disabled
Attendance blocked until enabled.

---

# 8.4 Duplicate Attendance
Second request rejected.

---

# 8.5 Expired Session
Attendance rejected.

---

# 8.6 Device Change
Re-authentication required.

---

# 9. Out of Scope (MVP)

The following are excluded from MVP:

- facial recognition
- ERP integration
- AI analytics
- timetable AI automation
- NFC attendance
- smartwatch support

---

# 10. Technical Constraints

## Mobile Framework
React Native + Expo.

---

## Backend Framework
FastAPI.

---

## Database
PostgreSQL.

---

## Hosting
Cloud-hosted deployment.

---

# 11. Success Criteria

The MVP is considered successful if:

- attendance completes reliably
- BLE + QR fallback works
- duplicate attendance blocked
- proxy attendance significantly reduced
- low-end devices function reliably
- faculty adoption remains practical

---

# 12. Future Scope

Potential future features:

- ERP integration
- AI attendance prediction
- biometric verification
- institution analytics
- classroom IoT integration
- NFC attendance

---

# 13. Final Product Statement

APAS is designed as a deployment-ready attendance infrastructure focused on:
- operational simplicity
- layered security
- low-end compatibility
- institutional scalability

The platform prioritizes practical reliability over unnecessary complexity and is intended to evolve from a college pilot into a scalable institutional SaaS platform.
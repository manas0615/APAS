# APAS — Vision Document

Version: 1.0  
Project Name: APAS (Anti-Proxy Attendance System)  
Project Type: Mobile-first Smart Attendance Platform  
Primary Target: Colleges and Educational Institutions  
Architecture Model: BLE + Dynamic QR Hybrid Attendance System

---

# 1. Introduction

APAS (Anti-Proxy Attendance System) is a next-generation attendance management platform designed to eliminate proxy attendance in educational institutions through proximity-aware cryptographic attendance validation.

The system replaces traditional paper attendance, static QR codes, and manual roll calls with a hybrid architecture combining:

- Bluetooth Low Energy (BLE) proximity verification
- Dynamic cryptographically-signed QR tokens
- Time-windowed attendance sessions
- Device-bound student authentication
- Campus geofence validation
- Real-time backend validation

The goal of APAS is to create a lightweight, scalable, low-cost, deployment-ready attendance infrastructure that works reliably even on low-end Android devices commonly used by students.

---

# 2. Core Problem Statement

Traditional attendance systems in colleges suffer from severe weaknesses:

## Existing Problems

### 2.1 Proxy Attendance
Students mark attendance for absent classmates using:
- paper signatures
- shared QR screenshots
- login sharing
- manual manipulation

### 2.2 Static QR Vulnerability
Most QR-based attendance systems use:
- reusable QR codes
- long validity windows
- unsecured payloads

These can be:
- photographed
- forwarded on WhatsApp
- reused later

### 2.3 Faculty Time Loss
Manual attendance consumes:
- 5–15 minutes per lecture
- operational teaching time
- administrative effort

### 2.4 Poor Attendance Transparency
Students often:
- realize attendance shortage too late
- lack subject-wise tracking
- cannot estimate recovery requirements

### 2.5 Lack of Auditability
Existing systems often:
- lack fraud logs
- lack timestamp verification
- lack device traceability
- lack operational analytics

---

# 3. Vision Statement

APAS aims to become a secure, lightweight, scalable, and deployment-ready institutional attendance platform that makes proxy attendance practically infeasible while remaining fast and usable for real classroom environments.

The platform prioritizes:
- security
- reliability
- low-end device compatibility
- minimal faculty effort
- fast attendance workflows
- scalable backend architecture

---

# 4. Primary Objectives

## 4.1 Eliminate Proxy Attendance

Prevent:
- QR sharing
- replay attacks
- attendance duplication
- remote attendance
- account sharing

through layered validation mechanisms.

---

## 4.2 Reduce Faculty Workload

Enable faculty to:
- start attendance in one tap
- avoid manual roll calls
- monitor live attendance count
- generate reports instantly

---

## 4.3 Improve Student Awareness

Provide students:
- attendance percentages
- shortage warnings
- attendance history
- recovery projections

---

## 4.4 Create Audit-Ready Records

Maintain:
- timestamps
- device identifiers
- validation logs
- fraud attempt logs
- attendance session records

for institutional transparency.

---

# 5. Core System Philosophy

APAS follows the principle:

> Multiple lightweight security layers are more practical than one heavy verification system.

Instead of relying on expensive biometric infrastructure, APAS combines:
- BLE proximity
- dynamic QR rotation
- cryptographic token signing
- device binding
- geofence checks
- time-window validation

to create strong anti-proxy protection with minimal device requirements.

---

# 6. High-Level System Overview

## 6.1 Teacher Workflow

1. Faculty opens app
2. Faculty starts attendance session
3. Backend generates signed attendance token
4. Teacher device:
   - broadcasts BLE token
   - displays rotating QR code
5. Students mark attendance
6. Faculty monitors live attendance count

---

## 6.2 Student Workflow

1. Student opens app
2. App scans nearby BLE broadcasts
3. If BLE unavailable:
   - fallback QR scan used
4. Student app validates:
   - session token
   - time window
   - geofence
   - device identity
5. Attendance submitted
6. Confirmation displayed

---

# 7. Core Features

## 7.1 BLE Proximity Validation
Teacher device broadcasts rotating BLE attendance tokens.

Students must be physically near the classroom to receive valid attendance tokens.

---

## 7.2 Dynamic QR Fallback
A rotating QR code acts as:
- compatibility fallback
- non-BLE backup
- emergency attendance method

QR tokens rotate every 30 seconds.

---

## 7.3 Device Binding
Each student account is associated with a primary device identity.

Prevents:
- account sharing
- remote attendance fraud

---

## 7.4 Time-Window Enforcement
Attendance sessions remain valid only during configurable windows.

Example:
- 09:55 AM → 10:15 AM

---

## 7.5 Geofence Validation
Attendance requests must originate from inside approved campus boundaries.

---

## 7.6 Fraud Logging
Blocked attempts are recorded with:
- timestamp
- reason
- student ID
- device ID
- GPS coordinates

---

## 7.7 Attendance Analytics
Faculty and administrators can:
- monitor attendance trends
- identify shortages
- export reports
- generate eligibility lists

---

# 8. MVP Scope

The MVP focuses on reliability and deployability.

## Included in MVP

### Backend
- authentication
- attendance engine
- BLE token validation
- QR validation
- attendance logging
- geofence validation

### Student App
- login
- attendance marking
- BLE scanning
- QR scanning
- attendance dashboard

### Faculty App
- session creation
- BLE broadcasting
- QR generation
- live attendance count

### Dashboard
- attendance reports
- export CSV
- fraud logs

---

# 9. Features Excluded from MVP

The following are intentionally excluded from initial deployment:

## Excluded Features

### Face Recognition
Deferred due to:
- low-end device performance concerns
- privacy issues
- infrastructure cost

### ERP Integration
Deferred until stable pilot deployment.

### AI Analytics
Deferred until sufficient operational data exists.

### Background Auto-Attendance
Not included due to:
- Android restrictions
- battery concerns
- reliability issues

---

# 10. Target Devices

## Primary Target
Android smartphones commonly used in colleges.

### Minimum Recommended Specs
- Android 9+
- 3 GB RAM
- BLE support
- Camera support
- GPS support

---

# 11. Design Principles

## 11.1 Low-End Optimization
System must function reliably on:
- budget smartphones
- unstable networks
- low battery conditions

---

## 11.2 Fast Attendance Flow
Target attendance completion time:
< 5 seconds

---

## 11.3 Lightweight Architecture
Avoid:
- heavy AI inference
- large media uploads
- continuous background tracking

---

## 11.4 Reliability First
Attendance reliability is prioritized over visual complexity.

---

# 12. Security Philosophy

APAS uses layered lightweight security:

| Layer | Purpose |
|---|---|
| Dynamic Tokens | Prevent replay |
| BLE Proximity | Verify classroom presence |
| QR Rotation | Fallback verification |
| Device Binding | Prevent account sharing |
| Time Windows | Prevent delayed usage |
| Geofence | Prevent remote attendance |
| Duplicate Protection | One attendance per slot |

No single layer alone secures the system. Security comes from the combination of all validation layers.

---

# 13. Scalability Vision

Future versions may include:

- multi-college deployments
- ERP integration
- AI attendance analytics
- timetable automation
- smart classroom infrastructure
- NFC attendance
- institution-wide dashboards

---

# 14. Success Metrics

APAS will be considered successful if:

- proxy attendance attempts are significantly reduced
- attendance marking completes within seconds
- faculty adoption remains high
- low-end devices function reliably
- attendance records remain auditable
- system uptime remains stable during lectures

---

# 15. Final Vision

APAS aims to evolve into a deployment-ready institutional attendance infrastructure that balances:

- security
- speed
- simplicity
- affordability
- scalability

while remaining practical for real educational environments.

The system is designed not merely as a student project, but as a real operational platform capable of institutional deployment.
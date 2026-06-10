# APAS — Mobile Architecture Document

Version: 1.0  
Project Name: APAS (Anti-Proxy Attendance System)  
Document Type: Mobile Architecture  
Primary Platform: Android  
Secondary Platform: iOS  
Framework: React Native + Expo

---

# 1. Introduction

This document defines the complete mobile application architecture for APAS.

The mobile layer is responsible for:
- authentication
- BLE attendance scanning
- QR attendance fallback
- attendance dashboard
- faculty session management
- realtime attendance interaction

The mobile architecture prioritizes:
- low-end device compatibility
- lightweight performance
- battery efficiency
- fast attendance flow
- operational reliability

---

# 2. Mobile Architecture Philosophy

The APAS mobile app is designed around five core principles:

---

# 2.1 Reliability First

Attendance must work reliably under:
- weak internet
- low-end hardware
- aggressive battery optimizations

---

# 2.2 Lightweight UX

The app must:
- load quickly
- minimize memory usage
- avoid heavy animations
- avoid unnecessary background tasks

---

# 2.3 Fast Attendance Flow

Target attendance completion:
< 5 seconds

---

# 2.4 Security Without Friction

Security mechanisms should:
- remain mostly invisible
- avoid excessive user interaction
- avoid heavy verification flows

---

# 2.5 BLE + QR Hybrid Design

Primary attendance:
BLE

Fallback attendance:
QR scanning

---

# 3. Technology Stack

---

# 3.1 Core Framework

React Native + Expo

---

# 3.2 Language

TypeScript

Reason:
- better type safety
- better AI-generated consistency
- improved debugging

---

# 3.3 State Management

Recommended:
Zustand

Reason:
- lightweight
- simple
- low boilerplate

---

# 3.4 API Layer

Recommended:
React Query / TanStack Query

Purpose:
- caching
- retries
- loading state management

---

# 3.5 Navigation

Recommended:
React Navigation

---

# 3.6 BLE Library

Recommended:

```text
react-native-ble-plx
```

---

# 3.7 QR Scanner

Recommended:
expo-camera

---

# 3.8 Secure Storage

Recommended:
expo-secure-store

Used for:
- JWT storage
- session persistence

---

# 3.9 Location Services

Recommended:
expo-location

Used ONLY during:
attendance validation.

---

# 4. Application Modes

The app supports two operational modes.

---

# 4.1 Student Mode

Student responsibilities:
- mark attendance
- scan BLE
- scan QR
- view attendance history
- receive alerts

---

# 4.2 Faculty Mode

Faculty responsibilities:
- create sessions
- broadcast BLE
- display QR
- monitor attendance count

---

# 5. Mobile Folder Structure

Recommended structure:

```text
mobile/
│
├── src/
│   ├── api/
│   ├── components/
│   ├── screens/
│   ├── navigation/
│   ├── store/
│   ├── hooks/
│   ├── services/
│   ├── utils/
│   ├── constants/
│   ├── types/
│   └── assets/
```

---

# 6. Architectural Layers

---

# 6.1 Presentation Layer

Contains:
- screens
- UI components
- navigation

---

# 6.2 State Layer

Contains:
- auth state
- attendance state
- session state

---

# 6.3 Service Layer

Contains:
- BLE services
- API services
- secure storage
- QR services

---

# 6.4 Utility Layer

Contains:
- token helpers
- formatting utilities
- validation helpers

---

# 7. Authentication Architecture

---

# 7.1 Login Flow

```text
User Login
    ↓
API Authentication
    ↓
JWT Tokens Received
    ↓
Secure Local Storage
    ↓
Session Persisted
```

---

# 7.2 JWT Storage

Tokens stored using:
expo-secure-store

Never use:
AsyncStorage for JWTs.

---

# 7.3 Session Persistence

User remains logged in across app restarts.

---

# 8. Student App Architecture

---

# 8.1 Student Core Screens

| Screen | Purpose |
|---|---|
| Login | Authentication |
| Dashboard | Attendance overview |
| Mark Attendance | BLE + QR attendance |
| Attendance History | Lecture history |
| Profile | Account info |
| Notifications | Alerts |

---

# 8.2 Student Attendance Flow

```text
Open Attendance Screen
         ↓
BLE Scan Starts
         ↓
Token Retrieved
         ↓
GPS Retrieved
         ↓
Attendance API Request
         ↓
Success Confirmation
```

---

# 8.3 QR Fallback Flow

```text
BLE Failure
     ↓
QR Scanner Opens
     ↓
QR Token Retrieved
     ↓
Attendance API Request
```

---

# 9. Faculty App Architecture

---

# 9.1 Faculty Core Screens

| Screen | Purpose |
|---|---|
| Login | Authentication |
| Dashboard | Session overview |
| Start Session | Attendance creation |
| Live Session | Attendance monitoring |
| Reports | Attendance reports |

---

# 9.2 Faculty Attendance Flow

```text
Faculty Starts Session
         ↓
BLE Broadcast Starts
         ↓
QR Generated
         ↓
Live Count Updates
         ↓
Faculty Ends Session
```

---

# 10. BLE Mobile Architecture

---

# 10.1 Faculty BLE Responsibilities

Faculty device:
- broadcasts rotating tokens
- rotates BLE UUIDs
- stops broadcast after expiry

---

# 10.2 Student BLE Responsibilities

Student device:
- scans nearby broadcasts
- retrieves token
- stops scanning after success

---

# 10.3 BLE Battery Optimization

Student BLE scans:
- short duration
- explicit trigger only
- no background scanning

---

# 11. QR Architecture

---

# 11.1 QR Purpose

QR acts as:
- BLE fallback
- compatibility layer

---

# 11.2 QR Rotation

QR updates every:
30 seconds

---

# 11.3 QR Scanner Constraints

Scanner opens ONLY when:
BLE attendance fails.

---

# 12. GPS Architecture

---

# 12.1 GPS Philosophy

GPS requested ONLY during attendance marking.

Avoid:
continuous tracking.

---

# 12.2 GPS Flow

```text
Attendance Triggered
        ↓
Request Location Permission
        ↓
Fetch Current Coordinates
        ↓
Send Coordinates to Backend
```

---

# 13. Offline Strategy

---

# 13.1 Temporary Retry Queue

If attendance API fails:
- queue request temporarily
- retry automatically

---

# 13.2 Offline Constraints

Offline attendance validation NOT allowed permanently.

Server validation remains mandatory.

---

# 14. State Management Architecture

---

# 14.1 Global State

Recommended global state:

| State | Purpose |
|---|---|
| authStore | Authentication |
| attendanceStore | Attendance status |
| sessionStore | Active session |
| notificationStore | Notifications |

---

# 14.2 Query Caching

Use React Query for:
- attendance history
- dashboard data
- notifications

---

# 15. API Architecture

---

# 15.1 API Client

Centralized API client required.

Example responsibilities:
- JWT injection
- refresh token handling
- retry logic
- error normalization

---

# 15.2 API Error Handling

Handle:
- expired sessions
- invalid tokens
- weak internet
- server downtime

gracefully.

---

# 16. UI/UX Principles

---

# 16.1 Simplicity

UI must remain:
- minimal
- clean
- fast

Avoid:
heavy visual complexity.

---

# 16.2 Large Touch Targets

Important for:
quick classroom usage.

---

# 16.3 Minimal Steps

Attendance flow should require:
minimal interaction.

---

# 16.4 Loading States

Always show:
- BLE scanning state
- attendance submission state
- success/error feedback

---

# 17. Performance Optimization

---

# 17.1 Low-End Optimization Goals

Target devices:
- 3 GB RAM
- weak CPUs
- aggressive battery optimization

---

# 17.2 Optimization Rules

Avoid:
- unnecessary rerenders
- heavy animations
- large images
- memory-heavy libraries

---

# 17.3 BLE Optimization

Student scans:
- stop immediately after success
- limited timeout

---

# 17.4 API Optimization

Reduce:
- unnecessary requests
- duplicate fetches
- oversized payloads

---

# 18. Security Architecture

---

# 18.1 Secure Storage

Use:
expo-secure-store

for:
- JWTs
- refresh tokens

---

# 18.2 Device UUID

Store generated device UUID securely.

---

# 18.3 Client Trust Model

Client is NEVER trusted.

All validation remains server-side.

---

# 19. Permission Management

---

# 19.1 Required Permissions

Android permissions may include:
- Bluetooth
- Nearby Devices
- Camera
- Location

---

# 19.2 Permission UX

Permission prompts should:
- explain purpose clearly
- appear contextually
- avoid overwhelming users

---

# 20. Android Architecture Considerations

---

# 20.1 Primary Focus

Android-first optimization.

Reason:
primary institutional target.

---

# 20.2 OEM Battery Restrictions

Special testing required for:
- Xiaomi
- Oppo
- Vivo
- Realme

---

# 20.3 Android BLE Issues

BLE behavior varies heavily across devices.

Testing mandatory.

---

# 21. iOS Considerations

---

# 21.1 MVP Priority

iOS is secondary for MVP.

---

# 21.2 iOS Constraints

Potential issues:
- stricter BLE rules
- background restrictions

---

# 22. Notification Architecture

---

# 22.1 Notification Types

| Type | Purpose |
|---|---|
| Attendance Shortage | Warning |
| Session Confirmation | Success |
| Admin Alerts | Optional |

---

# 22.2 Push Service

Recommended:
Firebase Cloud Messaging (FCM)

---

# 23. Realtime Architecture

Realtime updates used for:
- live attendance count
- faculty dashboards

---

# 24. Error Handling Philosophy

---

# 24.1 User-Friendly Errors

Errors should remain:
- clear
- actionable
- non-technical

---

# 24.2 Common Errors

| Error | User Message |
|---|---|
| BLE unavailable | Enable Bluetooth |
| GPS disabled | Enable Location |
| Session expired | Attendance session expired |
| Weak internet | Retrying connection |

---

# 25. Logging Strategy

Mobile app logs:
- BLE failures
- API failures
- attendance attempts

Do NOT log:
- passwords
- JWT tokens
- secrets

---

# 26. Testing Requirements

---

# 26.1 Device Testing

Test on:
- low-end Android devices
- mid-range Android devices
- Android 10+
- multiple OEMs

---

# 26.2 BLE Testing

Test:
- detection speed
- signal reliability
- timeout behavior

---

# 26.3 QR Testing

Test:
- low-light scanning
- older cameras
- rotated QR

---

# 27. Future Enhancements

Potential future additions:
- dark mode
- biometric unlock
- NFC attendance
- smartwatch integration

NOT required for MVP.

---

# 28. Final Mobile Philosophy

The APAS mobile architecture is designed around:
- lightweight performance
- low-end reliability
- rapid attendance flow
- operational simplicity
- scalable modularity

The mobile layer intentionally prioritizes:
- attendance reliability
- battery efficiency
- fast UX
- classroom practicality

over unnecessary mobile complexity.
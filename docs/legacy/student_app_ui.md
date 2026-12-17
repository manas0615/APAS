# APAS — Student Mobile UI Specification

Version: 1.0  
Project Name: APAS (Anti-Proxy Attendance System)  
Document Type: Student App UI Module  
Module Priority: IMPORTANT  
Primary Stack: React Native + Expo + TypeScript

---

# 1. Introduction

This document defines the complete student-side mobile UI architecture for APAS.

The student application is responsible for:
- authentication
- attendance marking
- BLE attendance scanning
- QR fallback scanning
- attendance history
- attendance percentage viewing
- notifications

The student UI must prioritize:
- speed
- simplicity
- low-end Android compatibility
- minimal interaction
- classroom practicality

---

# 2. UI Philosophy

The APAS student UI follows these principles:

---

# 2.1 Attendance First

The MOST important action:
Mark Attendance.

This action must always remain:
- visible
- fast
- simple

---

# 2.2 Low-End Optimization

UI must work smoothly on:
- 3 GB RAM devices
- weak CPUs
- older Android devices

Avoid:
- heavy animations
- complex transitions
- excessive rendering

---

# 2.3 Minimal Navigation Complexity

Students should never need:
deep nested menus.

---

# 2.4 Fast Interaction

Attendance flow target:
under 5 seconds.

---

# 3. Mobile Stack

| Technology | Purpose |
|---|---|
| React Native | Mobile framework |
| Expo | Runtime |
| TypeScript | Type safety |
| React Navigation | Navigation |
| Zustand | State management |
| React Query | API state |
| react-native-ble-plx | BLE |
| expo-camera | QR scanning |

---

# 4. Folder Structure

```text
mobile/
│
├── src/
│   ├── screens/
│   │   ├── auth/
│   │   ├── dashboard/
│   │   ├── attendance/
│   │   ├── history/
│   │   ├── notifications/
│   │   └── profile/
│   │
│   ├── components/
│   ├── hooks/
│   ├── services/
│   ├── navigation/
│   ├── store/
│   └── utils/
```

---

# 5. Navigation Structure

---

# 5.1 Navigation Philosophy

Keep navigation:
- shallow
- simple
- predictable

---

# 5.2 Main Navigation

```text
Login
   ↓
Dashboard
   ├── Mark Attendance
   ├── Attendance History
   ├── Notifications
   └── Profile
```

---

# 6. Required Screens

| Screen | Purpose |
|---|---|
| Splash Screen | App startup |
| Login Screen | Authentication |
| Dashboard Screen | Main home |
| Attendance Screen | BLE attendance |
| QR Scanner Screen | QR fallback |
| Attendance History Screen | History |
| Attendance Percentage Screen | Statistics |
| Notifications Screen | Alerts |
| Profile Screen | User details |

---

# 7. Splash Screen

---

# 7.1 Responsibilities

- load stored session
- validate JWT
- restore auth state

---

# 7.2 Splash Constraints

Must load quickly:
under 2 seconds.

---

# 8. Login Screen

---

# 8.1 Required Fields

| Field | Type |
|---|---|
| PRN | Input |
| Password | Secure input |

---

# 8.2 Login Flow

```text
Enter Credentials
      ↓
Submit Login
      ↓
Loading State
      ↓
JWT Received
      ↓
Dashboard Navigation
```

---

# 8.3 Required States

| State | Required |
|---|---|
| Loading | Yes |
| Invalid credentials | Yes |
| Network failure | Yes |

---

# 8.4 UI Constraints

Avoid:
- unnecessary graphics
- complex animations

---

# 9. Dashboard Screen

---

# 9.1 Purpose

Primary student home screen.

---

# 9.2 Required Components

| Component | Purpose |
|---|---|
| Attendance Button | Main attendance action |
| Attendance Percentage | Quick stats |
| Recent Sessions | History preview |
| Notifications | Alerts |

---

# 9.3 Main CTA

Primary button:

```text
Mark Attendance
```

Must remain:
large and visible.

---

# 10. Attendance Screen

---

# 10.1 Purpose

Primary BLE attendance workflow.

---

# 10.2 Attendance Flow

```text
Open Screen
     ↓
BLE Scan Starts
     ↓
Searching State
     ↓
Token Found
     ↓
Location Fetch
     ↓
Attendance Submit
     ↓
Success State
```

---

# 10.3 Required States

| State | Required |
|---|---|
| Scanning | Yes |
| Success | Yes |
| Timeout | Yes |
| BLE disabled | Yes |
| Permission denied | Yes |

---

# 10.4 BLE Scan UI

Must show:
- scanning indicator
- status text
- retry button
- QR fallback option

---

# 11. QR Scanner Screen

---

# 11.1 Purpose

Fallback attendance method.

---

# 11.2 Scanner Flow

```text
Open Camera
      ↓
Scan QR
      ↓
Extract Token
      ↓
Submit Attendance
```

---

# 11.3 Required Components

| Component | Purpose |
|---|---|
| Camera Preview | QR scanning |
| Scan Guide | User alignment |
| Loading State | Submission |
| Error State | Invalid QR |

---

# 12. Attendance Success Screen

---

# 12.1 Required Information

Display:
- subject name
- timestamp
- attendance method

---

# 12.2 Success UX

Must feel:
instant and responsive.

---

# 13. Attendance History Screen

---

# 13.1 Purpose

Display past attendance records.

---

# 13.2 Required Fields

| Field | Purpose |
|---|---|
| Subject | Lecture |
| Date | Timestamp |
| Status | Present/Absent |
| Method | BLE/QR |

---

# 13.3 List Optimization

Use:
FlatList

Never:
ScrollView for long history.

---

# 14. Attendance Percentage Screen

---

# 14.1 Purpose

Display attendance statistics.

---

# 14.2 Required Components

| Component | Purpose |
|---|---|
| Overall Percentage | Main metric |
| Subject Breakdown | Detailed stats |
| Warning Indicator | Shortage alert |

---

# 15. Notifications Screen

---

# 15.1 Notification Types

| Type | Purpose |
|---|---|
| Attendance shortage | Warning |
| Session confirmation | Attendance success |
| Admin alert | General info |

---

# 15.2 Notification Constraints

Avoid:
notification spam.

---

# 16. Profile Screen

---

# 16.1 Required Information

Display:
- full name
- PRN
- department
- class
- registered device

---

# 16.2 Required Actions

| Action | Required |
|---|---|
| Logout | Yes |
| Refresh session | Optional |

---

# 17. BLE UI Integration

---

# 17.1 BLE Status States

| State | UI |
|---|---|
| Scanning | Loader |
| Success | Green confirmation |
| Failed | Retry |
| Disabled | Enable prompt |

---

# 17.2 Timeout Handling

If scan timeout occurs:
show QR fallback.

---

# 18. Permission UX

---

# 18.1 Required Permissions

| Permission | Purpose |
|---|---|
| Bluetooth | BLE attendance |
| Location | Geofence validation |
| Camera | QR scanning |

---

# 18.2 Permission Philosophy

Request permissions:
contextually.

Avoid:
permission overload at startup.

---

# 19. Error Handling

---

# 19.1 Common Errors

| Error | UI Message |
|---|---|
| BLE disabled | Enable Bluetooth |
| GPS disabled | Enable Location |
| Session expired | Session expired |
| Network error | Retry connection |

---

# 19.2 Error UX Philosophy

Errors should be:
- short
- clear
- actionable

---

# 20. Zustand State Structure

---

# 20.1 Auth Store

```text
user
accessToken
refreshToken
isAuthenticated
```

---

# 20.2 Attendance Store

```text
isScanning
attendanceStatus
lastAttendance
```

---

# 20.3 Notification Store

```text
notifications
unreadCount
```

---

# 21. API Integration

---

# 21.1 Required APIs

| API | Purpose |
|---|---|
| Login | Authentication |
| Mark Attendance | Attendance |
| Attendance History | History |
| Percentage | Statistics |
| Notifications | Alerts |

---

# 21.2 API Client Requirements

Handle:
- JWT injection
- refresh tokens
- retry logic
- auth expiry

---

# 22. Performance Optimization

---

# 22.1 Required Optimizations

| Optimization | Required |
|---|---|
| FlatList usage | Yes |
| Memoization | Yes |
| Minimal rerenders | Yes |
| Lightweight animations | Yes |

---

# 22.2 Avoid

Avoid:
- large assets
- unnecessary libraries
- heavy charts

---

# 23. Low-End Device Strategy

---

# 23.1 Target Devices

Support:
- Android 9+
- 3 GB RAM devices
- budget phones

---

# 23.2 UI Constraints

Keep UI:
- simple
- fast
- memory-efficient

---

# 24. Required Testing

---

# 24.1 Student Flow Tests

Test:
- login
- BLE attendance
- QR fallback
- history loading
- logout

---

# 24.2 Real Device Testing

MANDATORY.

Especially:
- Xiaomi
- Vivo
- Oppo
- Realme

---

# 25. Recommended Build Order

```text
Navigation
    ↓
Login Screen
    ↓
Dashboard
    ↓
Attendance Screen
    ↓
QR Scanner
    ↓
History Screen
```

---

# 26. MVP Constraints

The MVP intentionally avoids:
- advanced animations
- social features
- dark mode
- customizable themes

Reason:
focus on attendance reliability.

---

# 27. Future Enhancements

Potential future additions:
- biometric unlock
- dark mode
- timetable integration
- attendance analytics

NOT required for MVP.

---

# 28. Final Student UI Philosophy

The APAS student UI is designed around:
- fast attendance flow
- low-end Android compatibility
- classroom practicality
- minimal interaction
- operational reliability

The UI intentionally prioritizes:
- attendance speed
- clarity
- battery efficiency
- responsive interaction

over unnecessary visual complexity.
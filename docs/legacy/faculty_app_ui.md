# APAS — Faculty Mobile UI Specification

Version: 1.0  
Project Name: APAS (Anti-Proxy Attendance System)  
Document Type: Faculty App UI Module  
Module Priority: IMPORTANT  
Primary Stack: React Native + Expo + TypeScript

---

# 1. Introduction

This document defines the complete faculty-side mobile UI architecture for APAS.

The faculty application is responsible for:
- authentication
- attendance session creation
- BLE token broadcasting
- QR display
- realtime attendance monitoring
- attendance exports
- manual attendance overrides

The faculty UI must prioritize:
- speed
- operational clarity
- low-friction classroom workflow
- realtime visibility
- reliability

---

# 2. Faculty UI Philosophy

The APAS faculty UI follows these principles:

---

# 2.1 Session Control First

The MOST important faculty actions are:
- Start Attendance Session
- End Attendance Session

These actions must remain:
- highly visible
- simple
- fast

---

# 2.2 Realtime Visibility

Faculty must immediately see:
- live attendance count
- active session state
- BLE broadcast status

---

# 2.3 Minimal Classroom Friction

Attendance session setup should require:
minimal taps.

---

# 2.4 Reliability Over Complexity

UI should prioritize:
- operational stability
- large controls
- responsive interaction

over visual complexity.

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
| react-native-ble-plx | BLE broadcasting |
| react-native-qrcode-svg | QR rendering |

---

# 4. Folder Structure

```text
mobile/
│
├── src/
│   ├── screens/
│   │   ├── faculty/
│   │   ├── sessions/
│   │   ├── reports/
│   │   └── auth/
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
- predictable
- fast

---

# 5.2 Main Navigation

```text
Login
   ↓
Faculty Dashboard
   ├── Start Session
   ├── Live Session
   ├── Attendance Reports
   └── Profile
```

---

# 6. Required Screens

| Screen | Purpose |
|---|---|
| Splash Screen | Session restore |
| Login Screen | Authentication |
| Faculty Dashboard | Main control center |
| Start Session Screen | Session creation |
| Live Session Screen | Active attendance |
| QR Display Screen | QR fallback |
| Attendance Report Screen | Export/reporting |
| Profile Screen | Faculty details |

---

# 7. Login Screen

---

# 7.1 Required Fields

| Field | Type |
|---|---|
| Faculty Code | Input |
| Password | Secure input |

---

# 7.2 Login Flow

```text
Enter Credentials
      ↓
Submit Login
      ↓
JWT Received
      ↓
Dashboard Navigation
```

---

# 8. Faculty Dashboard

---

# 8.1 Purpose

Main operational control center.

---

# 8.2 Required Components

| Component | Purpose |
|---|---|
| Start Session Button | Main action |
| Active Session Card | Current lecture |
| Recent Sessions | History |
| Reports Shortcut | Exports |

---

# 8.3 Main CTA

Primary button:

```text
Start Attendance Session
```

Must remain:
large and highly visible.

---

# 9. Start Session Screen

---

# 9.1 Purpose

Create new attendance session.

---

# 9.2 Required Inputs

| Input | Purpose |
|---|---|
| Subject | Lecture |
| Class | Student group |
| Duration | Optional |

---

# 9.3 Session Creation Flow

```text
Select Subject
      ↓
Select Class
      ↓
Start Session
      ↓
Backend Session Created
      ↓
BLE Broadcast Starts
      ↓
Navigate To Live Session
```

---

# 10. Live Session Screen

---

# 10.1 Purpose

Main realtime attendance monitoring screen.

---

# 10.2 Required Components

| Component | Purpose |
|---|---|
| Live Attendance Count | Realtime updates |
| BLE Status Indicator | Broadcast state |
| Dynamic QR Display | QR fallback |
| Session Timer | Remaining duration |
| End Session Button | Close session |

---

# 10.3 Live Count Updates

Attendance count should update:
realtime via WebSocket.

---

# 10.4 BLE Status States

| State | UI |
|---|---|
| Broadcasting | Active indicator |
| Failed | Error indicator |
| Restarting | Loading indicator |

---

# 11. QR Display Section

---

# 11.1 Purpose

Fallback attendance mechanism.

---

# 11.2 QR Requirements

QR must:
- refresh every 30 seconds
- remain large
- remain highly visible

---

# 11.3 QR Countdown

Display:
remaining token lifetime.

Example:

```text
QR Refresh In: 12s
```

---

# 12. Session Timer

---

# 12.1 Purpose

Show remaining session duration.

---

# 12.2 Timer Requirements

Display:
- elapsed time
- remaining time
- session expiry warning

---

# 13. End Session Flow

---

# 13.1 Flow

```text
Tap End Session
      ↓
Confirmation Modal
      ↓
Stop BLE Broadcast
      ↓
Invalidate Tokens
      ↓
Close Session
```

---

# 13.2 Confirmation Modal

Prevent:
accidental session termination.

---

# 14. Attendance Reports Screen

---

# 14.1 Purpose

View/export attendance reports.

---

# 14.2 Required Components

| Component | Purpose |
|---|---|
| Subject Filter | Filtering |
| Class Filter | Filtering |
| Export CSV Button | Download |
| Attendance Table | Records |

---

# 14.3 Export Support

Supported format:
CSV

---

# 15. Attendance Table

---

# 15.1 Required Fields

| Field | Purpose |
|---|---|
| Student Name | Identity |
| PRN | Student identifier |
| Timestamp | Attendance time |
| Method | BLE/QR |

---

# 15.2 List Optimization

Use:
FlatList

for performance.

---

# 16. Manual Attendance Override

---

# 16.1 Purpose

Faculty can manually mark attendance.

---

# 16.2 Override Constraints

Overrides MUST:
- require reason
- generate audit logs

---

# 17. Profile Screen

---

# 17.1 Required Information

Display:
- faculty name
- faculty code
- department

---

# 17.2 Required Actions

| Action | Required |
|---|---|
| Logout | Yes |
| Refresh Session | Optional |

---

# 18. BLE UI Integration

---

# 18.1 Faculty BLE States

| State | UI |
|---|---|
| Active | Green indicator |
| Failed | Red indicator |
| Restarting | Loading |

---

# 18.2 Broadcast Failure UX

If BLE fails:
show QR fallback prominently.

---

# 19. WebSocket Integration

---

# 19.1 Purpose

Realtime attendance updates.

---

# 19.2 WebSocket Data

Display:
- live count
- attendance events
- session activity

---

# 20. Error Handling

---

# 20.1 Common Errors

| Error | Message |
|---|---|
| BLE unavailable | Bluetooth required |
| Session expired | Session ended |
| Network issue | Connection unstable |
| QR refresh failure | Retry QR |

---

# 20.2 Error UX

Errors must remain:
- short
- clear
- actionable

---

# 21. Zustand State Structure

---

# 21.1 Session Store

```text
activeSession
liveAttendanceCount
sessionTimer
isBroadcasting
```

---

# 21.2 Auth Store

```text
faculty
accessToken
refreshToken
isAuthenticated
```

---

# 22. API Integration

---

# 22.1 Required APIs

| API | Purpose |
|---|---|
| Faculty Login | Authentication |
| Start Session | Session creation |
| End Session | Session closure |
| Live Count | Attendance updates |
| Export Reports | CSV export |

---

# 22.2 WebSocket Endpoint

```text
/ws/session/{session_id}
```

---

# 23. Performance Optimization

---

# 23.1 Required Optimizations

| Optimization | Required |
|---|---|
| FlatList usage | Yes |
| Minimal rerenders | Yes |
| Lightweight UI | Yes |
| Optimized timers | Yes |

---

# 23.2 Avoid

Avoid:
- heavy charts
- unnecessary animations
- oversized assets

---

# 24. Low-End Device Compatibility

---

# 24.1 Target Devices

Support:
- Android 9+
- low-end faculty devices
- budget phones

---

# 24.2 BLE Constraints

Broadcast must remain:
stable on weak devices.

---

# 25. Required Testing

---

# 25.1 Faculty Flow Tests

Test:
- login
- session creation
- BLE broadcast
- QR refresh
- live attendance count
- session closure

---

# 25.2 Real Device Testing

MANDATORY.

Especially:
- Xiaomi
- Vivo
- Oppo
- Realme

---

# 26. Recommended Build Order

```text
Navigation
    ↓
Login Screen
    ↓
Dashboard
    ↓
Start Session Screen
    ↓
Live Session Screen
    ↓
Reports Screen
```

---

# 27. MVP Constraints

The MVP intentionally avoids:
- advanced analytics
- timetable automation
- dark mode
- ERP integration

Reason:
focus on stable attendance operations.

---

# 28. Future Enhancements

Potential future additions:
- analytics dashboard
- attendance heatmaps
- timetable sync
- institution analytics

NOT required for MVP.

---

# 29. Final Faculty UI Philosophy

The APAS faculty UI is designed around:
- fast classroom operation
- realtime attendance visibility
- BLE reliability
- operational simplicity
- low-end Android compatibility

The UI intentionally prioritizes:
- attendance control
- clarity
- responsiveness
- deployment practicality

over unnecessary UI complexity.
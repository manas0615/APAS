# APAS — Low-End Device Optimization Strategy

Version: 1.0  
Project Name: APAS (Anti-Proxy Attendance System)  
Document Type: Performance & Low-End Optimization  
Primary Target Devices: Budget Android Smartphones

---

# 1. Introduction

This document defines the low-end device optimization strategy for APAS.

APAS is specifically designed to work reliably on:
- budget Android smartphones
- low RAM devices
- weak CPUs
- unstable internet connections
- aggressively optimized OEM Android builds

This optimization strategy is CRITICAL because:
- the majority of students use low/mid-range Android devices
- classroom environments require reliability
- BLE + QR attendance must remain fast and battery efficient

---

# 2. Optimization Philosophy

The APAS optimization strategy follows five principles:

---

# 2.1 Reliability Over Visual Complexity

Attendance reliability is ALWAYS more important than:
- animations
- heavy UI effects
- complex transitions

---

# 2.2 Minimize Background Processing

Avoid:
- continuous scanning
- heavy synchronization
- unnecessary listeners
- persistent services

---

# 2.3 Battery Efficiency First

Attendance operations should:
- execute quickly
- stop immediately after success
- minimize GPS usage
- minimize BLE scan duration

---

# 2.4 Lightweight Memory Usage

The app must:
- avoid memory-heavy libraries
- reduce rerenders
- optimize state management

---

# 2.5 Minimal Network Overhead

Network requests should:
- remain small
- remain compressed
- avoid redundant fetching

---

# 3. Target Device Specifications

---

# 3.1 Primary Device Targets

| Component | Minimum Target |
|---|---|
| Android Version | Android 9+ |
| RAM | 3 GB |
| CPU | Entry-level Snapdragon/MediaTek |
| Storage | 32 GB |
| Bluetooth | BLE support required |

---

# 3.2 Expected Device Types

Common OEMs:
- Xiaomi
- Realme
- Vivo
- Oppo
- Samsung budget series

---

# 4. Mobile Performance Goals

---

# 4.1 App Launch Time

Target:
< 3 seconds

---

# 4.2 Attendance Completion Time

Target:
< 5 seconds

---

# 4.3 BLE Discovery Time

Target:
< 5 seconds

---

# 4.4 API Response Time

Target:
< 500 ms average

---

# 5. React Native Optimization Strategy

---

# 5.1 Framework Choice

Use:
React Native + Expo

Reason:
- faster development
- stable ecosystem
- lower integration overhead

---

# 5.2 TypeScript Usage

Use TypeScript to:
- reduce runtime errors
- improve maintainability
- improve AI-generated code consistency

---

# 5.3 Lightweight State Management

Recommended:
Zustand

Avoid:
heavy Redux boilerplate unless necessary.

---

# 5.4 Minimize Global State

Store globally ONLY:
- auth state
- attendance state
- notifications

Avoid:
massive shared state trees.

---

# 6. Rendering Optimization

---

# 6.1 Avoid Unnecessary Rerenders

Use:
- React.memo
- useCallback
- useMemo

where appropriate.

---

# 6.2 FlatList Optimization

Always use:
FlatList

for:
- attendance history
- notifications
- reports

Avoid:
ScrollView for large datasets.

---

# 6.3 Image Optimization

Avoid:
- large PNGs
- unnecessary image assets
- high-resolution graphics

Use:
compressed assets.

---

# 6.4 Animation Constraints

Keep animations:
- minimal
- lightweight
- optional

Avoid:
heavy animation libraries.

---

# 7. BLE Optimization Strategy

---

# 7.1 BLE Philosophy

BLE should:
- scan briefly
- stop immediately after attendance success

Avoid:
continuous background scanning.

---

# 7.2 Student Scan Duration

Recommended:
5–10 seconds max.

---

# 7.3 Faculty Broadcast Duration

Broadcast only during:
active attendance sessions.

---

# 7.4 Avoid Persistent Connections

Do NOT:
- pair devices
- maintain BLE sessions
- stream data

Use:
advertisement packets only.

---

# 7.5 BLE Payload Optimization

BLE packets should remain:
small and compact.

Target:
< 200 bytes.

---

# 8. GPS Optimization Strategy

---

# 8.1 GPS Philosophy

Fetch GPS ONLY during:
attendance validation.

Avoid:
continuous location tracking.

---

# 8.2 Single Fetch Model

Use:
one-time location fetch.

Do NOT:
subscribe to continuous updates.

---

# 8.3 Timeout Strategy

GPS request timeout:
5–10 seconds max.

---

# 8.4 Accuracy Tradeoff

Moderate accuracy preferred over:
battery-intensive high precision.

---

# 9. API Optimization

---

# 9.1 Minimize API Calls

Attendance flow should use:
minimal network requests.

---

# 9.2 Request Compression

Use:
compact JSON payloads.

---

# 9.3 Avoid Polling

Prefer:
WebSockets for realtime updates.

Avoid:
high-frequency polling.

---

# 9.4 Query Caching

Use:
React Query caching.

Purpose:
- reduce duplicate requests
- reduce bandwidth usage

---

# 10. Database Optimization

---

# 10.1 Indexed Queries

Frequently queried fields must be indexed.

Examples:
- session_id
- student_id
- subject_id

---

# 10.2 Attendance Query Optimization

Optimize:
- attendance percentage queries
- attendance history queries
- shortage reports

---

# 11. Offline Optimization

---

# 11.1 Temporary Retry Queue

If network fails:
- temporarily cache attendance request
- retry automatically

---

# 11.2 Offline Constraints

Offline validation is NOT allowed permanently.

Server validation remains mandatory.

---

# 11.3 Retry Limits

Avoid:
infinite retry loops.

---

# 12. Android OEM Optimization Issues

---

# 12.1 Aggressive Battery Management

Problematic OEMs:
- Xiaomi
- Vivo
- Oppo
- Realme

These devices often:
- kill background tasks
- restrict BLE
- delay notifications

---

# 12.2 Mitigation Strategy

Avoid dependence on:
- background BLE scanning
- persistent services
- aggressive background sync

---

# 12.3 User Guidance

Potential future feature:
battery optimization instructions.

NOT required for MVP.

---

# 13. Memory Optimization

---

# 13.1 Memory Goals

Target:
stable operation on 3 GB RAM devices.

---

# 13.2 Avoid Large Dependencies

Avoid:
- unnecessary libraries
- large UI frameworks
- heavy charting engines

---

# 13.3 Lazy Loading

Use:
lazy-loaded screens when appropriate.

---

# 14. Bundle Size Optimization

---

# 14.1 Keep APK Lightweight

Goal:
small install size.

---

# 14.2 Remove Unused Dependencies

Regularly audit:
- npm packages
- unused assets
- debug dependencies

---

# 15. Logging Optimization

---

# 15.1 Development Logging

Verbose logging allowed only in:
development builds.

---

# 15.2 Production Logging

Production builds should:
- minimize logs
- disable debug traces

---

# 16. UI Optimization

---

# 16.1 Simplified UI

Prefer:
simple layouts over complex visuals.

---

# 16.2 Fast Navigation

Navigation transitions should remain:
quick and lightweight.

---

# 16.3 Large Touch Areas

Improve usability in classroom environments.

---

# 17. Notification Optimization

---

# 17.1 Push Notifications Only

Use:
Firebase Cloud Messaging.

Avoid:
custom persistent notification services.

---

# 17.2 Notification Frequency

Avoid:
excessive notifications.

---

# 18. Battery Usage Targets

---

# 18.1 Attendance Session Battery Impact

Attendance operation should consume:
minimal battery.

---

# 18.2 BLE Usage Constraints

BLE scanning active ONLY during:
attendance marking.

---

# 18.3 GPS Usage Constraints

GPS active ONLY during:
attendance validation.

---

# 19. Backend Optimization

---

# 19.1 Fast Validation Pipeline

Attendance validation should remain:
lightweight and fast.

---

# 19.2 Minimal Response Payloads

Avoid:
oversized JSON responses.

---

# 19.3 Connection Pooling

Use:
database connection pooling.

---

# 20. Performance Testing Strategy

---

# 20.1 Required Device Testing

Test on:
- low-end Android devices
- older Android versions
- budget OEM phones

---

# 20.2 Required Performance Metrics

Measure:
- BLE scan speed
- attendance completion speed
- battery usage
- memory usage
- app startup time

---

# 21. Explicit MVP Exclusions

The MVP intentionally avoids:
- facial recognition
- realtime AI inference
- continuous tracking
- background auto-attendance

Reason:
low-end device compatibility.

---

# 22. Future Optimization Scope

Potential future improvements:
- native BLE optimization
- Hermes tuning
- advanced caching
- offline-first sync engine

NOT required for MVP.

---

# 23. Optimization Checklist

---

# 23.1 Mobile Checklist

| Optimization | Required |
|---|---|
| BLE timeout limits | Yes |
| GPS single fetch | Yes |
| FlatList usage | Yes |
| JWT secure storage | Yes |
| Minimal animations | Yes |

---

# 23.2 Backend Checklist

| Optimization | Required |
|---|---|
| Indexed queries | Yes |
| FastAPI async endpoints | Yes |
| Lightweight responses | Yes |
| Connection pooling | Yes |

---

# 24. Final Optimization Philosophy

APAS is designed for:
real-world educational environments.

Therefore the system prioritizes:
- reliability
- low-end compatibility
- battery efficiency
- lightweight operation
- fast attendance flow

over unnecessary complexity.

The optimization strategy intentionally focuses on:
- practical usability
- stable classroom operation
- low infrastructure overhead
- scalable lightweight architecture.
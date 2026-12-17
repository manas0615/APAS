# APAS — MVP Development Roadmap

Version: 1.0  
Project Name: APAS (Anti-Proxy Attendance System)  
Document Type: Execution Roadmap  
Timeline Target: 7-Day MVP Sprint

---

# 1. Introduction

This document defines the complete execution roadmap for building the APAS MVP in approximately 7 days using:
- AI-assisted engineering
- modular development
- parallel implementation
- rapid iteration workflows

The roadmap is optimized for:
- Antigravity workflows
- Claude Opus Thinking
- Gemini 3.1 Pro
- Cursor/Windsurf assistance
- rapid deployment iteration

This is NOT a traditional enterprise roadmap.

This is:
> an AI-agent-assisted rapid production sprint.

---

# 2. Roadmap Philosophy

The APAS roadmap prioritizes:

- working MVP first
- backend reliability
- attendance engine stability
- BLE reliability
- deployment readiness

NOT:
- perfect architecture
- excessive optimization
- unnecessary features

---

# 3. MVP Success Definition

The MVP is considered successful if:

- student login works
- faculty login works
- attendance session creation works
- BLE attendance works
- QR fallback works
- attendance validation works
- duplicate prevention works
- attendance logs persist correctly
- deployment works on cloud infrastructure

---

# 4. AI Development Philosophy

The project should aggressively leverage AI coding agents.

---

# 4.1 Claude Opus Thinking Usage

Use Claude for:
- backend architecture
- FastAPI routes
- attendance engine
- security validation
- DB models
- auth systems

Claude excels at:
- architecture consistency
- backend reasoning
- security pipelines

---

# 4.2 Gemini 3.1 Pro Usage

Use Gemini for:
- React Native UI
- Expo setup
- screen generation
- component generation
- UI debugging

Gemini excels at:
- frontend iteration
- React Native generation
- visual structures

---

# 4.3 Cursor/Windsurf Usage

Use for:
- repo-wide edits
- debugging
- multi-file refactors
- AI autocomplete

---

# 4.4 Antigravity Strategy

Use Antigravity for:
- module-isolated development
- context-specific prompting
- rapid code iteration

Each module should have:
- dedicated prompt
- dedicated context docs
- isolated development scope

---

# 5. Recommended Development Order

The order below is CRITICAL.

Do NOT start BLE before backend auth exists.

Do NOT build dashboards before attendance APIs exist.

---

# 6. Phase Breakdown

| Phase | Focus |
|---|---|
| Phase 1 | Backend Foundation |
| Phase 2 | Authentication |
| Phase 3 | Attendance Engine |
| Phase 4 | BLE + QR |
| Phase 5 | Mobile Screens |
| Phase 6 | Dashboard + Reports |
| Phase 7 | Deployment + Testing |

---

# 7. Day-by-Day Execution Plan

---

# DAY 1 — Backend Foundation

---

# Goals

Build:
- FastAPI foundation
- PostgreSQL integration
- SQLAlchemy models
- Alembic setup
- Docker setup
- project structure

---

# Deliverables

By end of Day 1:

✅ FastAPI running  
✅ PostgreSQL connected  
✅ Database migrations working  
✅ Docker working  
✅ Base folder structure complete  

---

# AI Agent Allocation

| Agent | Responsibility |
|---|---|
| Claude Opus | Backend architecture |
| Gemini | Optional frontend bootstrap |

---

# Modules To Build

- database setup
- SQLAlchemy models
- config system
- env loading
- Docker config
- migration setup

---

# Priority

CRITICAL

Everything depends on this phase.

---

# DAY 2 — Authentication System

---

# Goals

Build:
- JWT authentication
- login system
- refresh tokens
- secure password hashing
- device registration

---

# Deliverables

✅ Student login  
✅ Faculty login  
✅ JWT middleware  
✅ Device binding foundation  
✅ Secure auth APIs  

---

# AI Agent Allocation

| Agent | Responsibility |
|---|---|
| Claude Opus | JWT + auth architecture |
| Gemini | Login UI screens |

---

# Modules To Build

- auth routes
- JWT helpers
- password hashing
- auth middleware
- secure storage integration

---

# Priority

CRITICAL

---

# DAY 3 — Attendance Engine

---

# Goals

Build:
- attendance sessions
- rotating tokens
- attendance validation
- duplicate prevention
- fraud logging

---

# Deliverables

✅ Session creation  
✅ Attendance marking  
✅ Token rotation  
✅ Fraud logs  
✅ Validation pipeline  

---

# AI Agent Allocation

| Agent | Responsibility |
|---|---|
| Claude Opus | Attendance engine |
| Gemini | Attendance screens |

---

# Modules To Build

- attendance APIs
- session management
- token generation
- validation pipeline
- fraud logging

---

# Priority

MOST CRITICAL MODULE

This is the heart of APAS.

---

# DAY 4 — BLE + QR Integration

---

# Goals

Build:
- BLE broadcasting
- BLE scanning
- QR generation
- QR scanning
- fallback flow

---

# Deliverables

✅ Faculty BLE broadcast  
✅ Student BLE scan  
✅ QR fallback working  
✅ Attendance submission via BLE  
✅ Attendance submission via QR  

---

# AI Agent Allocation

| Agent | Responsibility |
|---|---|
| Gemini | React Native BLE integration |
| Claude | BLE protocol validation |

---

# Modules To Build

- BLE service
- BLE scanner
- BLE broadcaster
- QR service
- QR scanner
- token retrieval

---

# Important

REAL DEVICE TESTING REQUIRED.

BLE emulators are unreliable.

---

# DAY 5 — Student + Faculty Mobile UI

---

# Goals

Build:
- dashboards
- attendance history
- live session screens
- realtime attendance count

---

# Deliverables

✅ Student dashboard  
✅ Faculty dashboard  
✅ Attendance history  
✅ Live attendance count  
✅ Notifications  

---

# AI Agent Allocation

| Agent | Responsibility |
|---|---|
| Gemini | Mobile UI |
| Claude | API integration debugging |

---

# Modules To Build

- dashboard screens
- history screens
- session screens
- realtime updates
- navigation

---

# DAY 6 — Deployment + Testing

---

# Goals

Deploy:
- backend
- database
- mobile testing builds

Test:
- BLE reliability
- attendance validation
- fraud prevention

---

# Deliverables

✅ Railway deployment  
✅ Supabase PostgreSQL deployment  
✅ APK build  
✅ Attendance testing  
✅ Production environment variables  

---

# AI Agent Allocation

| Agent | Responsibility |
|---|---|
| Claude | Deployment/debugging |
| Gemini | UI fixes |

---

# Modules To Build

- deployment configs
- production environment
- CI/CD basics
- APK generation

---

# DAY 7 — Stabilization + Polish

---

# Goals

Fix:
- crashes
- BLE inconsistencies
- edge cases
- deployment bugs

Improve:
- UX
- reliability
- performance

---

# Deliverables

✅ Stable attendance flow  
✅ Reliable BLE scans  
✅ Optimized mobile UX  
✅ Final testing pass  
✅ Demo-ready MVP  

---

# Priority

STABILITY OVER NEW FEATURES

---

# 8. Module Development Priority

---

# Tier 1 — Critical

Must work first:

- authentication
- attendance engine
- BLE attendance
- QR fallback
- database integrity

---

# Tier 2 — Important

Build after core system:

- dashboards
- reports
- notifications

---

# Tier 3 — Optional MVP Enhancements

Only if time remains:

- analytics
- advanced UI polish
- animations
- advanced fraud heuristics

---

# 9. Recommended Folder Development Order

---

# Backend

```text
backend/
│
├── core/
├── models/
├── schemas/
├── services/
├── api/
└── websocket/
```

---

# Mobile

```text
mobile/
│
├── screens/
├── services/
├── store/
├── components/
└── navigation/
```

---

# 10. Git Workflow

---

# 10.1 Branching Strategy

```text
main
develop
feature/*
```

---

# 10.2 Commit Frequency

Commit aggressively:
after every working feature.

---

# 10.3 Recommended Commit Style

```text
feat: implement BLE scanner
fix: resolve duplicate attendance issue
```

---

# 11. AI Prompting Strategy

---

# 11.1 One Module Per Prompt

Never ask AI to:
"build the whole app."

Instead:
- isolate modules
- provide focused context
- provide exact requirements

---

# 11.2 Feed Relevant Docs Only

Example:

For BLE module:
provide:
- ble_protocol.md
- attendance_engine.md
- api_contracts.md

NOT all docs.

---

# 11.3 Context Efficiency

Avoid:
massive prompts with entire project.

Use:
focused module prompts.

---

# 12. Recommended Prompting Flow

---

# Example

```text
You are building the BLE scanner module for APAS.

Read:
- ble_protocol.md
- attendance_engine.md
- mobile_architecture.md

Requirements:
- React Native
- react-native-ble-plx
- Android-first optimization
- stop scan after attendance success
- low-end optimization required

Generate:
- service architecture
- BLE scan hook
- scan lifecycle
- optimized React Native implementation
```

---

# 13. Testing Strategy

---

# 13.1 Core Testing Priority

Test:
- duplicate attendance
- expired tokens
- BLE failure
- QR fallback
- device mismatch

---

# 13.2 Physical Device Testing

MANDATORY.

Especially:
- low-end Android phones
- Xiaomi
- Realme
- Vivo

---

# 13.3 Classroom Simulation

Simulate:
- multiple students simultaneously
- weak internet
- BLE collisions

---

# 14. Common Failure Risks

---

# 14.1 BLE Instability

Mitigation:
- QR fallback
- retry scan logic

---

# 14.2 Expo BLE Limitations

Possible need:
Expo development builds.

---

# 14.3 Token Bugs

Mitigation:
strict backend validation.

---

# 14.4 Time Synchronization

Use:
server-side timestamp authority.

---

# 15. Recommended MVP Scope Discipline

DO NOT ADD:
- facial recognition
- AI attendance scoring
- ERP integration
- advanced analytics

during MVP sprint.

These destroy sprint velocity.

---

# 16. Recommended Daily Workflow

---

# Morning

- architecture planning
- module prompts
- backend implementation

---

# Afternoon

- frontend integration
- BLE testing
- debugging

---

# Evening

- deployment
- testing
- commit stabilization

---

# 17. Recommended Demo Flow

Final demo should show:

1. Faculty starts session
2. BLE broadcast begins
3. Student scans BLE
4. Attendance marked
5. QR fallback demonstrated
6. Fraud attempt rejected
7. Dashboard updates live

---

# 18. Success Metrics

The sprint succeeds if:

- attendance works reliably
- proxy attendance becomes difficult
- BLE works on real devices
- QR fallback works reliably
- deployment is stable

---

# 19. Final Roadmap Philosophy

The APAS roadmap is designed around:
- rapid AI-assisted engineering
- practical deployment readiness
- lightweight scalable architecture
- focused MVP execution

The roadmap intentionally prioritizes:
- reliability
- operational simplicity
- real-world classroom usability
- rapid iteration speed

over unnecessary feature complexity.
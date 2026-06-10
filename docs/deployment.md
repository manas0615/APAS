# APAS — Deployment Architecture Document

Version: 1.0  
Project Name: APAS (Anti-Proxy Attendance System)  
Document Type: Deployment & Infrastructure Guide  
Deployment Type: Cloud-Based MVP Deployment

---

# 1. Introduction

This document defines the complete deployment architecture for APAS.

The deployment strategy prioritizes:
- rapid MVP deployment
- low infrastructure cost
- scalability
- operational simplicity
- easy maintenance
- fast iteration

The infrastructure is intentionally designed for:
- student-led deployment
- rapid development cycles
- cloud-native architecture
- future SaaS scalability

---

# 2. Deployment Philosophy

The APAS deployment architecture follows five principles:

---

# 2.1 MVP First

Initial deployment prioritizes:
- speed
- reliability
- simplicity

NOT enterprise-scale complexity.

---

# 2.2 Low Operational Cost

The MVP should run affordably while supporting:
- live classroom usage
- real attendance sessions
- concurrent users

---

# 2.3 Easy Developer Onboarding

Developers should be able to:
- clone repository
- configure environment
- start services quickly

---

# 2.4 Cloud-Native Infrastructure

The system should:
- deploy via containers
- scale horizontally later
- remain provider-flexible

---

# 2.5 Future SaaS Scalability

Architecture should evolve toward:
- multi-college deployments
- tenant isolation
- managed scaling

---

# 3. Infrastructure Overview

---

# 3.1 High-Level Deployment Diagram

```text
+---------------------------------------------------+
|                  MOBILE CLIENTS                   |
|---------------------------------------------------|
| Student App              Faculty App              |
+---------------------+-----------------------------+
                      |
                      |
                  HTTPS API
                      |
                      ↓
+---------------------------------------------------+
|                CLOUD BACKEND LAYER                |
|---------------------------------------------------|
| FastAPI Backend                                   |
| WebSocket Server                                  |
| Attendance Engine                                 |
+---------------------+-----------------------------+
                      |
                      |
                      ↓
+---------------------------------------------------+
|                 DATABASE LAYER                    |
|---------------------------------------------------|
| PostgreSQL                                        |
| Attendance Logs                                   |
| Fraud Logs                                        |
+---------------------------------------------------+
```

---

# 4. Recommended MVP Stack

---

# 4.1 Backend Hosting

Recommended:
Railway

Alternative:
- Render
- Fly.io
- AWS EC2

---

# 4.2 Database Hosting

Recommended:
Supabase PostgreSQL

Alternative:
- Railway PostgreSQL
- Neon
- AWS RDS

---

# 4.3 Mobile Distribution

Initial:
- APK distribution
- internal testing builds

Later:
- Google Play Store
- Apple App Store

---

# 4.4 Media Storage

Recommended:
Supabase Storage or AWS S3

Used minimally in MVP.

---

# 5. Deployment Architecture

---

# 5.1 Backend Deployment

FastAPI backend deployed as:
Docker container

---

# 5.2 Database Deployment

Managed PostgreSQL instance.

Purpose:
- automated backups
- reliability
- easier scaling

---

# 5.3 Realtime Deployment

WebSockets hosted within:
FastAPI service initially.

Separate realtime infrastructure NOT required for MVP.

---

# 6. Repository Structure

Recommended structure:

```text
APAS/
│
├── backend/
├── mobile/
├── dashboard/
├── docs/
├── infra/
├── docker-compose.yml
└── README.md
```

---

# 7. Docker Architecture

---

# 7.1 Why Docker

Docker ensures:
- consistent environments
- easier deployment
- easier onboarding
- reduced dependency conflicts

---

# 7.2 Backend Dockerization

Backend must run inside:
Docker container.

---

# 7.3 Recommended Backend Dockerfile

Example structure:

```dockerfile
FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .

RUN pip install -r requirements.txt

COPY . .

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

---

# 8. Docker Compose

Recommended for local development.

---

# 8.1 Local Stack

```text
FastAPI
PostgreSQL
Redis (optional future)
```

---

# 8.2 Recommended docker-compose.yml Structure

```yaml
services:
  api:
    build: ./backend

  db:
    image: postgres
```

Detailed implementation handled later.

---

# 9. Environment Variables

ALL secrets must use environment variables.

Never hardcode secrets.

---

# 9.1 Required Environment Variables

```env
DATABASE_URL=
JWT_SECRET=
JWT_REFRESH_SECRET=
TOKEN_ROTATION_INTERVAL=
TOKEN_EXPIRY_SECONDS=
CORS_ALLOWED_ORIGINS=
```

---

# 9.2 Optional Variables

```env
FCM_SERVER_KEY=
SENTRY_DSN=
REDIS_URL=
```

---

# 10. Railway Deployment Strategy

---

# 10.1 Recommended MVP Deployment

Use Railway for:
- backend deployment
- fast iteration
- automatic builds

---

# 10.2 Railway Benefits

| Benefit | Reason |
|---|---|
| Fast Setup | Deploy quickly |
| Easy Environment Variables | Simpler ops |
| PostgreSQL Support | Built-in DB |
| GitHub Integration | CI/CD simplicity |

---

# 10.3 Railway Deployment Flow

```text
Push to GitHub
        ↓
Railway Auto Deploy
        ↓
Environment Variables Loaded
        ↓
FastAPI Container Starts
```

---

# 11. Supabase PostgreSQL Setup

---

# 11.1 Why Supabase

Benefits:
- managed PostgreSQL
- backups
- easy dashboard
- scalable

---

# 11.2 Recommended Usage

Use ONLY:
- PostgreSQL
- optional storage

Avoid:
Supabase auth for MVP unless needed.

---

# 12. Domain Setup

---

# 12.1 Recommended Domains

Examples:

```text
api.apas.app
dashboard.apas.app
```

---

# 12.2 SSL Requirements

HTTPS mandatory.

SSL handled by:
- Railway
- Render
- Cloudflare

---

# 13. CI/CD Pipeline

---

# 13.1 Recommended Flow

```text
Git Push
    ↓
GitHub Repository
    ↓
Railway Auto Deploy
```

---

# 13.2 Branch Strategy

Recommended:

| Branch | Purpose |
|---|---|
| main | Production |
| develop | Active development |
| feature/* | Feature branches |

---

# 14. Mobile Deployment Strategy

---

# 14.1 Expo Development

Use:
Expo development builds.

---

# 14.2 APK Distribution

Initial testing via:
direct APK distribution.

---

# 14.3 Play Store Deployment

Later:
Google Play Internal Testing.

---

# 15. Logging Infrastructure

---

# 15.1 Backend Logging

Backend logs:
- attendance requests
- fraud attempts
- API failures
- BLE validation issues

---

# 15.2 Logging Recommendations

Recommended:
structured JSON logging.

---

# 15.3 Log Storage

Initial:
Railway logs sufficient.

Future:
- ELK stack
- Grafana
- Loki

---

# 16. Monitoring

---

# 16.1 MVP Monitoring

Simple monitoring sufficient:
- uptime
- API health
- database health

---

# 16.2 Recommended Monitoring Tools

| Tool | Purpose |
|---|---|
| UptimeRobot | Uptime monitoring |
| Sentry | Error tracking |
| Railway Metrics | Resource monitoring |

---

# 17. Database Backup Strategy

---

# 17.1 Backup Frequency

Recommended:
daily backups.

---

# 17.2 Critical Data

Critical tables:
- attendance_logs
- fraud_logs
- audit_logs

---

# 17.3 Backup Retention

Recommended:
7–30 days.

---

# 18. Security Deployment Requirements

---

# 18.1 HTTPS Mandatory

All traffic encrypted.

---

# 18.2 Secret Isolation

Secrets stored ONLY in:
environment variables.

---

# 18.3 Database Security

Restrict:
- public DB access
- weak passwords

---

# 18.4 CORS Configuration

Restrict allowed origins.

---

# 19. Scaling Strategy

---

# 19.1 MVP Scale Target

Expected MVP load:
- hundreds of students
- simultaneous attendance submissions

---

# 19.2 Future Scaling

Potential additions:
- Redis caching
- load balancer
- horizontal scaling
- CDN

NOT required for MVP.

---

# 20. Cost Estimation

---

# 20.1 MVP Monthly Cost

Approximate:

| Service | Estimated Cost |
|---|---|
| Railway | ₹1000–₹3000 |
| PostgreSQL | ₹500–₹2000 |
| Domain | ₹100/month equivalent |
| Monitoring | Mostly free |
| Total | ₹2k–₹5k/month |

---

# 21. Failure Recovery

---

# 21.1 Backend Failure

Recommended:
automatic restart policy.

---

# 21.2 Database Failure

Use:
managed PostgreSQL backups.

---

# 21.3 Attendance API Failure

Frontend should:
retry temporarily.

---

# 22. Deployment Security Checklist

---

# 22.1 Required Security Rules

| Rule | Status |
|---|---|
| HTTPS enabled | Required |
| JWT secrets secured | Required |
| DB password secured | Required |
| CORS configured | Required |
| Environment variables isolated | Required |

---

# 23. Local Development Setup

---

# 23.1 Required Software

| Software | Purpose |
|---|---|
| Docker | Containers |
| Node.js | React Native |
| Python 3.12+ | Backend |
| PostgreSQL | Database |
| Expo CLI | Mobile app |

---

# 23.2 Recommended Local Workflow

```text
Clone Repo
    ↓
Setup Environment Variables
    ↓
Run Docker Compose
    ↓
Start Expo App
```

---

# 24. Future Infrastructure Scope

Potential future upgrades:
- Kubernetes
- Redis
- distributed workers
- analytics pipelines
- microservices

NOT required for MVP.

---

# 25. Disaster Recovery Philosophy

The deployment architecture prioritizes:
- quick recovery
- low operational overhead
- reliable attendance continuity

over enterprise-scale complexity.

---

# 26. Final Deployment Philosophy

The APAS deployment architecture is designed around:
- rapid MVP delivery
- low-cost operation
- scalable cloud deployment
- operational simplicity
- future SaaS evolution

The infrastructure intentionally prioritizes:
- reliability
- maintainability
- easy onboarding
- lightweight scalability

while remaining deployable by a small student development team.
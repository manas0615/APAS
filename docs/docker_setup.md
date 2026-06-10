# APAS — Docker & Infrastructure Setup Specification

Version: 1.0  
Project Name: APAS (Anti-Proxy Attendance System)  
Document Type: Docker & Infrastructure Setup  
Module Priority: IMPORTANT  
Primary Stack: Docker + FastAPI + PostgreSQL + React Native

---

# 1. Introduction

This document defines the Docker architecture and infrastructure setup for APAS.

The Docker setup is responsible for:
- local development consistency
- reproducible environments
- simplified onboarding
- backend deployment
- PostgreSQL orchestration
- future cloud deployment readiness

The infrastructure is intentionally optimized for:
- rapid MVP deployment
- small-team development
- AI-assisted development workflows

---

# 2. Docker Philosophy

The APAS Docker strategy follows these principles:

---

# 2.1 Simplicity First

Avoid:
- Kubernetes
- microservices
- distributed complexity

for MVP.

---

# 2.2 Reproducible Environments

Every developer should be able to:

```text
Clone Repo
    ↓
Run Docker
    ↓
Start Development
```

with minimal setup issues.

---

# 2.3 Backend Isolation

Backend dependencies must remain:
- containerized
- isolated
- reproducible

---

# 2.4 Cloud-Ready Structure

The Docker architecture should remain:
deployment-ready for:
- Railway
- Render
- Fly.io
- AWS

---

# 3. Infrastructure Overview

---

# 3.1 MVP Infrastructure Stack

| Service | Purpose |
|---|---|
| FastAPI | Backend |
| PostgreSQL | Database |
| Docker | Containerization |
| Railway | Deployment |
| Supabase PostgreSQL | Managed DB |

---

# 3.2 High-Level Architecture

```text
React Native App
        ↓
FastAPI Backend
        ↓
PostgreSQL Database
```

---

# 4. Repository Structure

```text
APAS/
│
├── backend/
├── mobile/
├── docs/
├── infra/
├── docker-compose.yml
└── README.md
```

---

# 5. Backend Docker Setup

---

# 5.1 Backend Dockerfile Location

```text
/backend/Dockerfile
```

---

# 5.2 Recommended Backend Dockerfile

```dockerfile
FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .

RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

---

# 5.3 Backend Container Responsibilities

Container should:
- run FastAPI
- expose API
- connect to PostgreSQL
- load environment variables

---

# 6. PostgreSQL Docker Setup

---

# 6.1 PostgreSQL Image

Use official image:

```text
postgres:16
```

---

# 6.2 Database Container Responsibilities

Container handles:
- attendance persistence
- auth persistence
- fraud logs
- attendance sessions

---

# 7. Docker Compose Setup

---

# 7.1 docker-compose.yml Location

```text
/docker-compose.yml
```

---

# 7.2 Recommended docker-compose.yml

```yaml
version: "3.9"

services:

  api:
    build:
      context: ./backend
    container_name: apas-api

    ports:
      - "8000:8000"

    volumes:
      - ./backend:/app

    env_file:
      - ./backend/.env

    depends_on:
      - db

  db:
    image: postgres:16
    container_name: apas-db

    restart: always

    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
      POSTGRES_DB: apas_db

    ports:
      - "5432:5432"

    volumes:
      - postgres_data:/var/lib/postgresql/data

volumes:
  postgres_data:
```

---

# 8. Environment Variables

---

# 8.1 Backend Environment File

Location:

```text
/backend/.env
```

---

# 8.2 Required Backend Variables

```env
DATABASE_URL=postgresql://postgres:password@db:5432/apas_db

JWT_SECRET=super_secret_key
JWT_REFRESH_SECRET=super_refresh_secret

TOKEN_ROTATION_INTERVAL=30
TOKEN_EXPIRY_SECONDS=30
```

---

# 9. Local Development Workflow

---

# 9.1 Startup Flow

```text
Clone Repository
      ↓
Create .env
      ↓
Run Docker Compose
      ↓
Start Backend
      ↓
Start Expo App
```

---

# 9.2 Start Docker Services

```bash
docker-compose up --build
```

---

# 9.3 Run Detached

```bash
docker-compose up -d
```

---

# 9.4 Stop Services

```bash
docker-compose down
```

---

# 10. Database Migrations

---

# 10.1 Migration Tool

Use:
Alembic

---

# 10.2 Migration Folder

```text
/backend/migrations/
```

---

# 10.3 Generate Migration

```bash
alembic revision --autogenerate -m "initial schema"
```

---

# 10.4 Apply Migration

```bash
alembic upgrade head
```

---

# 11. FastAPI Container Requirements

---

# 11.1 Required Backend Packages

```text
fastapi
uvicorn
sqlalchemy
alembic
asyncpg
psycopg2-binary
python-jose
passlib[bcrypt]
pydantic
python-dotenv
```

---

# 11.2 Backend Runtime

Recommended:
Python 3.12+

---

# 12. PostgreSQL Requirements

---

# 12.1 Required Extensions

Optional future:
- pgcrypto
- uuid-ossp

---

# 12.2 Database Constraints

Must support:
- UUIDs
- indexing
- concurrent attendance writes

---

# 13. Mobile Development

---

# 13.1 Mobile NOT Dockerized

React Native app runs:
outside Docker.

Reason:
Expo development simplicity.

---

# 13.2 Mobile Startup

```bash
cd mobile

npm install

npx expo start
```

---

# 14. Railway Deployment

---

# 14.1 Recommended MVP Hosting

Use:
Railway

for:
- backend deployment
- automatic builds
- simple infrastructure

---

# 14.2 Railway Deployment Flow

```text
Push GitHub Repo
       ↓
Railway Detects Dockerfile
       ↓
Build Container
       ↓
Deploy API
```

---

# 15. Supabase PostgreSQL

---

# 15.1 Recommended Production DB

Use:
Supabase PostgreSQL

instead of self-hosted DB for production MVP.

---

# 15.2 Why Supabase

Benefits:
- managed backups
- reliability
- easy scaling
- dashboard tooling

---

# 16. Production Environment Variables

Production secrets MUST use:
Railway environment variables.

Never commit:
real `.env` files.

---

# 17. Health Check Endpoint

---

# 17.1 Required Endpoint

```http
GET /health
```

---

# 17.2 Response Example

```json
{
  "status": "healthy"
}
```

---

# 18. Logging

---

# 18.1 Backend Logging

Log:
- attendance requests
- auth failures
- fraud attempts
- session creation

---

# 18.2 Docker Logs

View logs:

```bash
docker-compose logs
```

---

# 18.3 Follow Logs

```bash
docker-compose logs -f
```

---

# 19. Development Commands

---

# 19.1 Build Containers

```bash
docker-compose build
```

---

# 19.2 Start Containers

```bash
docker-compose up
```

---

# 19.3 Stop Containers

```bash
docker-compose down
```

---

# 19.4 Remove Volumes

```bash
docker-compose down -v
```

---

# 20. Recommended Local Ports

| Service | Port |
|---|---|
| FastAPI | 8000 |
| PostgreSQL | 5432 |
| Expo Dev Server | 8081 |

---

# 21. Security Constraints

---

# 21.1 Never Commit Secrets

Never push:
- JWT secrets
- database passwords
- production `.env`

---

# 21.2 HTTPS Required

Production deployments MUST use:
HTTPS.

---

# 21.3 Database Access

Production DB should:
- reject public unrestricted access
- use strong credentials

---

# 22. Performance Constraints

---

# 22.1 MVP Scale Target

Target:
100+ simultaneous attendance requests.

---

# 22.2 Backend Requirements

FastAPI must:
- use async endpoints
- minimize DB latency
- support connection pooling

---

# 23. Recommended Build Order

```text
Dockerfile
    ↓
docker-compose.yml
    ↓
Environment Variables
    ↓
PostgreSQL Setup
    ↓
FastAPI Integration
    ↓
Railway Deployment
```

---

# 24. Required Testing

---

# 24.1 Local Infrastructure Tests

Test:
- container startup
- DB connectivity
- migration execution
- backend availability

---

# 24.2 Deployment Tests

Test:
- Railway deployment
- production DB connectivity
- environment loading

---

# 25. MVP Constraints

The MVP intentionally avoids:
- Kubernetes
- distributed containers
- Redis clustering
- service mesh

Reason:
maintain deployment simplicity.

---

# 26. Future Infrastructure Enhancements

Potential future additions:
- Redis caching
- background workers
- analytics pipeline
- horizontal scaling

NOT required for MVP.

---

# 27. Final Infrastructure Philosophy

The APAS Docker architecture is designed around:
- reproducible development
- rapid deployment
- lightweight infrastructure
- operational simplicity
- scalable MVP deployment

The infrastructure intentionally prioritizes:
- development speed
- deployment reliability
- onboarding simplicity
- low operational overhead

over unnecessary enterprise infrastructure complexity.
"""
APAS Backend — API Router Aggregator

Collects all API sub-routers into a single router that is mounted
on the main FastAPI application.

New feature routers should be registered here as they are built.
"""

from fastapi import APIRouter

from app.api.health import router as health_router
from app.api.auth.routes import router as auth_router
from app.api.admin.routes import router as admin_router
from app.api.attendance.routes import router as attendance_router
from app.api.analytics.routes import router as analytics_router
from app.api.export.routes import router as export_router
from app.api.notifications.routes import router as notifications_router
from app.api.metadata.routes import router as metadata_router

# ── Root API Router ────────────────────────────────────
api_router = APIRouter()

# ── Register sub-routers ──────────────────────────────
api_router.include_router(health_router)
api_router.include_router(auth_router)
api_router.include_router(admin_router)
api_router.include_router(attendance_router)
api_router.include_router(analytics_router, prefix="/analytics", tags=["Analytics"])
api_router.include_router(export_router)
api_router.include_router(notifications_router)
api_router.include_router(metadata_router, prefix="/metadata", tags=["Metadata"])

from app.api.early_warning.routes import router as early_warning_router
api_router.include_router(early_warning_router, prefix="/early-warning")

from app.api.reports.routes import router as reports_router
api_router.include_router(reports_router)

from app.api.faculty.routes import router as faculty_router
api_router.include_router(faculty_router)

from app.api.admin.enrollment_routes import router as enrollment_router
api_router.include_router(enrollment_router)

# Phase 3+: Add feature routers here, e.g.:
# api_router.include_router(sessions_router,    prefix="/sessions",   tags=["Sessions"])

"""
APAS Backend — Admin User Management Routes

All endpoints require ADMIN role authorization.

Endpoints:
  POST /admin/students    — Create a new student account
  GET  /admin/students    — List all students
  POST /admin/faculty     — Create a new faculty account
  GET  /admin/faculty     — List all faculty
"""

from typing import Optional, Tuple
from uuid import UUID
from datetime import datetime

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.auth.dependencies import require_admin
from app.db.session import get_db
from app.schemas.admin import (
    CreateFacultyRequest,
    CreateFacultyResponse,
    CreateStudentRequest,
    CreateStudentResponse,
    FacultyListResponse,
    StudentListResponse,
)
from app.schemas.attendance import SessionHistoryPaginatedResponse, SessionReportResponse
from app.services.admin_service import AdminService

router = APIRouter(prefix="/admin", tags=["Admin"])


# ── POST /admin/students ──────────────────────────────

@router.post(
    "/students",
    response_model=CreateStudentResponse,
    status_code=201,
    summary="Create Student",
    description="Create a new student account. Admin only.",
)
async def create_student(
    body: CreateStudentRequest,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """
    Admin creates a student account:
      1. Validate input (Pydantic)
      2. Check PRN/email uniqueness
      3. Hash password with bcrypt
      4. Insert into database
      5. Return student (without password_hash)
    """
    student = await AdminService.create_student(db=db, data=body)
    return CreateStudentResponse(data=student)


# ── GET /admin/students ───────────────────────────────

@router.get(
    "/students",
    response_model=StudentListResponse,
    summary="List Students",
    description="List all students with optional pagination. Admin only.",
)
async def list_students(
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(100, ge=1, le=500, description="Max records to return"),
    is_active: Optional[bool] = Query(None, description="Filter by active status"),
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Return paginated list of students. Passwords are never exposed."""
    students, total = await AdminService.list_students(
        db=db, skip=skip, limit=limit, is_active=is_active
    )
    return StudentListResponse(data=students, total=total)


# ── POST /admin/faculty ───────────────────────────────

@router.post(
    "/faculty",
    response_model=CreateFacultyResponse,
    status_code=201,
    summary="Create Faculty",
    description="Create a new faculty account. Admin only.",
)
async def create_faculty(
    body: CreateFacultyRequest,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """
    Admin creates a faculty account:
      1. Validate input (Pydantic)
      2. Check faculty_code/email uniqueness
      3. Hash password with bcrypt
      4. Insert into database
      5. Return faculty (without password_hash)
    """
    faculty = await AdminService.create_faculty(db=db, data=body)
    return CreateFacultyResponse(data=faculty)


# ── GET /admin/faculty ────────────────────────────────

@router.get(
    "/faculty",
    response_model=FacultyListResponse,
    summary="List Faculty",
    description="List all faculty with optional pagination. Admin only.",
)
async def list_faculty(
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(100, ge=1, le=500, description="Max records to return"),
    is_active: Optional[bool] = Query(None, description="Filter by active status"),
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Return paginated list of faculty. Passwords are never exposed."""
    faculty_list, total = await AdminService.list_faculty(
        db=db, skip=skip, limit=limit, is_active=is_active
    )
    return FacultyListResponse(data=faculty_list, total=total)


# ── Dashboard & Device Management ─────────────────────

from app.schemas.admin import DashboardStatsResponse, DeviceListResponse, DeviceRevokeResponse

@router.get(
    "/dashboard/stats",
    response_model=DashboardStatsResponse,
    summary="Get Dashboard Stats",
    description="Get aggregated metrics for the admin dashboard.",
)
async def get_dashboard_stats(
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    stats = await AdminService.get_dashboard_stats(db)
    return DashboardStatsResponse(data=stats)


@router.get(
    "/devices",
    response_model=DeviceListResponse,
    summary="List Registered Devices",
    description="List all registered devices with pagination.",
)
async def list_devices(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=500),
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    devices, total = await AdminService.get_registered_devices(db, skip=skip, limit=limit)
    return DeviceListResponse(data=devices, total=total)


@router.delete(
    "/devices/{device_id}",
    response_model=DeviceRevokeResponse,
    summary="Revoke Device",
    description="Soft-revoke a student's device.",
)
async def revoke_device(
    device_id: UUID,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    try:
        admin_id, _ = current_user
        await AdminService.revoke_device(db, device_id, admin_id)
        from app.services.governance_service import GovernanceService
        admin_id, _ = current_user
        await GovernanceService.log_audit(
            db=db,
            action_type="DEVICE_REVOKED",
            actor_id=admin_id,
            actor_role="ADMIN",
            entity_type="DeviceRegistry",
            entity_id=str(device_id),
            details={}
        )
        return DeviceRevokeResponse(message="Device revoked successfully")
    except ValueError as e:
        from fastapi import HTTPException, status
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

@router.post(
    "/devices/{device_id}/restore",
    response_model=DeviceRevokeResponse, # Resuing response structure for simplicity
    summary="Restore Device",
    description="Restore a soft-revoked student's device.",
)
async def restore_device(
    device_id: UUID,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    try:
        admin_id, _ = current_user
        await AdminService.restore_device(db, device_id, admin_id)
        from app.services.governance_service import GovernanceService
        await GovernanceService.log_audit(
            db=db,
            action_type="DEVICE_RESTORED",
            actor_id=admin_id,
            actor_role="ADMIN",
            entity_type="DeviceRegistry",
            entity_id=str(device_id),
            details={}
        )
        return DeviceRevokeResponse(message="Device restored successfully")
    except ValueError as e:
        from fastapi import HTTPException, status
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.get(
    '/sessions/history',
    response_model=SessionHistoryPaginatedResponse,
    summary='Get Admin Session History',
)
async def get_admin_session_history(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    faculty_id: Optional[UUID] = None,
    classroom: Optional[str] = None,
    status: Optional[str] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    subject: Optional[str] = None,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    from app.services.attendance_service import AttendanceService
    skip = (page - 1) * page_size
    items, total = await AttendanceService.list_sessions_history(
        db=db, skip=skip, limit=page_size, faculty_id=faculty_id, classroom=classroom, status=status,
        start_date=start_date, end_date=end_date, subject=subject
    )
    import math
    return SessionHistoryPaginatedResponse(
        items=items, total=total, page=page, page_size=page_size, total_pages=math.ceil(total / page_size) if total > 0 else 0
    )

@router.get(
    '/sessions/{session_id}',
    response_model=SessionReportResponse,
    summary='Get Admin Session Details',
)
async def get_admin_session_details(
    session_id: UUID,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    from app.services.attendance_service import AttendanceService
    data = await AttendanceService.get_session_report(db, session_id, faculty_id=None)
    return SessionReportResponse(data=data)

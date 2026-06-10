from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
import uuid

from app.api.dependencies import get_db, require_admin, require_faculty
from app.services import analytics_service
from app.schemas.analytics import (
    InstitutionalAnalytics,
    DepartmentAnalyticsResponse,
    FacultyAnalytics,
    SubjectAnalyticsResponse,
    ClassroomAnalyticsResponse,
    GeofenceAnalytics,
    StudentAnalytics
)

router = APIRouter()

@router.get("/institutional", response_model=InstitutionalAnalytics)
async def get_institutional_analytics(
    db: AsyncSession = Depends(get_db),
    current_admin = Depends(require_admin)
):
    """Get high-level institutional analytics (Admin only)"""
    return await analytics_service.get_institutional_analytics(db)

@router.get("/department", response_model=DepartmentAnalyticsResponse)
async def get_department_analytics(
    db: AsyncSession = Depends(get_db),
    current_admin = Depends(require_admin)
):
    """Get department-level comparative analytics (Admin only)"""
    return await analytics_service.get_department_analytics(db)

from app.api.dependencies import get_db, require_admin, require_roles

@router.get("/faculty/{faculty_id}", response_model=FacultyAnalytics)
async def get_faculty_analytics(
    faculty_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(require_roles("ADMIN", "FACULTY"))
):
    """Get analytics for a specific faculty member"""
    user_id, role = current_user
    if role == "FACULTY" and user_id != faculty_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot access another faculty's analytics")
    return await analytics_service.get_faculty_analytics(db, faculty_id)

@router.get("/faculty/{faculty_id}/students")
async def get_faculty_students(
    faculty_id: uuid.UUID,
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(require_roles("ADMIN", "FACULTY"))
):
    """Get student attendance stats for a specific faculty"""
    user_id, role = current_user
    if role == "FACULTY" and user_id != faculty_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot access another faculty's students")
    
    data, total = await analytics_service.AnalyticsService.get_faculty_student_stats(db, faculty_id, skip=skip, limit=limit)
    return {"data": data, "total": total}

@router.get("/student/{student_id}", response_model=StudentAnalytics)
async def get_student_analytics(
    student_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(require_roles("ADMIN", "FACULTY"))
):
    """Get analytics for a specific student"""
    user_id, role = current_user
    return await analytics_service.get_student_analytics(db, student_id, current_user_id=user_id, role=role)

@router.get("/subject", response_model=SubjectAnalyticsResponse)
async def get_subject_analytics(
    db: AsyncSession = Depends(get_db),
    current_user = Depends(require_roles("ADMIN", "FACULTY"))
):
    """Get subject-wise attendance analytics"""
    user_id, role = current_user
    faculty_id = user_id if role == "FACULTY" else None
    return await analytics_service.get_subject_analytics(db, role=role, faculty_id=faculty_id)

@router.get("/classroom", response_model=ClassroomAnalyticsResponse)
async def get_classroom_analytics(
    db: AsyncSession = Depends(get_db),
    current_user = Depends(require_roles("ADMIN", "FACULTY"))
):
    """Get physical classroom utilization and fraud analytics"""
    user_id, role = current_user
    faculty_id = user_id if role == "FACULTY" else None
    return await analytics_service.get_classroom_analytics(db, role=role, faculty_id=faculty_id)

@router.get("/geofence", response_model=GeofenceAnalytics)
async def get_geofence_analytics(
    db: AsyncSession = Depends(get_db),
    current_admin = Depends(require_admin)
):
    """Get geofence validation modes and location fraud analytics"""
    return await analytics_service.get_geofence_analytics(db)



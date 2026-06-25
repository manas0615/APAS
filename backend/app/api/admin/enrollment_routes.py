from typing import List, Optional, Tuple
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.auth.dependencies import require_admin
from app.db.session import get_db
from app.schemas.admin import EnrollmentBucketResponse, BulkEnrollmentRequest, BulkEnrollmentResponse
from app.services.admin_service import AdminService

router = APIRouter(prefix="/admin", tags=["Admin Enrollments"])

@router.get(
    "/enrollment-buckets",
    response_model=EnrollmentBucketResponse,
    summary="Get Enrollment Buckets",
)
async def get_enrollment_buckets(
    department_id: Optional[UUID] = None,
    semester: Optional[int] = None,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    try:
        data = await AdminService.get_enrollment_buckets(db, department_id, semester)
        return EnrollmentBucketResponse(data=data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post(
    "/enrollments/bulk-assign",
    response_model=BulkEnrollmentResponse,
    summary="Bulk Assign Enrollments",
)
async def bulk_assign_enrollments(
    body: BulkEnrollmentRequest,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    admin_id, _ = current_user
    try:
        count = await AdminService.bulk_assign_enrollments(db, body, admin_id)
        return BulkEnrollmentResponse(assigned_count=count)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.delete(
    "/enrollments/{enrollment_id}",
    status_code=204,
    summary="Deactivate Enrollment",
)
async def deactivate_enrollment(
    enrollment_id: UUID,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    admin_id, _ = current_user
    try:
        await AdminService.deactivate_enrollment(db, enrollment_id, admin_id)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post(
    "/enrollments/{enrollment_id}/activate",
    status_code=204,
    summary="Activate Enrollment",
)
async def activate_enrollment(
    enrollment_id: UUID,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    admin_id, _ = current_user
    try:
        await AdminService.activate_enrollment(db, enrollment_id, admin_id)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get(
    "/enrollments",
    summary="Get Global Enrollments",
)
async def get_global_enrollments(
    skip: int = 0,
    limit: int = 100,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    try:
        data = await AdminService.get_global_enrollments(db, skip=skip, limit=limit)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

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

from fastapi import APIRouter, Depends, Query, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.auth.dependencies import require_admin
from app.db.session import get_db
from app.schemas.auth import AdminForcePasswordReset
from app.schemas.admin import (
    CreateFacultyRequest,
    CreateFacultyResponse,
    CreateStudentRequest,
    CreateStudentResponse,
    FacultyListResponse,
    StudentListResponse,
    StudentOut,
    FacultyOut,
    UpdateStudentRequest,
    UpdateFacultyRequest,
    BulkPromoteRequest,
    BulkPromoteResponse,
    RolloverRequest,
    RolloverResponse,
    BulkResetRequest,
    BulkResetResponse,
    BulkImportResponse,
    BulkDeleteRequest,
    BulkDeleteResponse,
    FactoryResetRequest,
    FactoryResetResponse
)
from app.schemas.attendance import SessionHistoryPaginatedResponse, SessionReportResponse
from app.services.admin_service import AdminService
from app.services.notification_service import NotificationService
from app.api.notifications.routes import NotificationListResponse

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
    student, temp_pwd = await AdminService.create_student(db=db, data=body)
    return CreateStudentResponse(data=student, temporary_password=temp_pwd)

@router.post(
    "/students/bulk-reset",
    response_model=BulkResetResponse,
    summary="Bulk Reset Student Passwords",
)
async def bulk_reset_students(
    body: BulkResetRequest,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    data = await AdminService.bulk_reset_students(db, body.user_ids)
    return BulkResetResponse(data=data)

@router.post(
    "/students/import",
    response_model=BulkImportResponse,
    summary="Bulk Import Students via CSV",
)
async def bulk_import_students(
    file: UploadFile = File(...),
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    content = await file.read()
    csv_content = content.decode("utf-8")
    result = await AdminService.bulk_import_students(db, csv_content)
    return BulkImportResponse(**result)

@router.post(
    "/students/bulk-delete",
    response_model=BulkDeleteResponse,
    summary="Bulk Delete Students",
)
async def bulk_delete_students(
    body: BulkDeleteRequest,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    from sqlalchemy.exc import IntegrityError
    from fastapi import HTTPException
    try:
        count = await AdminService.bulk_delete_students(db, body.ids)
        return BulkDeleteResponse(deleted_count=count)
    except IntegrityError:
        raise HTTPException(status_code=400, detail="Cannot delete one or more selected students because they are connected to existing data (e.g., attendance records).")

@router.put(
    "/students/{student_id}",
    response_model=StudentOut,
    summary="Update Student",
)
async def update_student(
    student_id: UUID,
    body: UpdateStudentRequest,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    try:
        return await AdminService.update_student(db, student_id, body)
    except ValueError as e:
        from fastapi import HTTPException, status
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

@router.post(
    "/students/{student_id}/reset-password",
    summary="Reset Student Password",
    description="Admin generates a new temporary password for a student and forces a password change.",
)
async def reset_student_password(
    student_id: UUID,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    try:
        temp_pwd = await AdminService.reset_student_password(db, student_id)
        from app.services.governance_service import GovernanceService
        admin_id, _ = current_user
        await GovernanceService.log_audit(
            db=db, action_type="STUDENT_PASSWORD_RESET", actor_id=admin_id, actor_role="ADMIN",
            entity_type="Student", entity_id=str(student_id), details={}
        )
        return {"success": True, "temporary_password": temp_pwd}
    except ValueError as e:
        from fastapi import HTTPException, status
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

# ── Class Management ────────────────────────────────

from app.schemas.metadata import ClassCreate, ClassUpdate, ClassResponse, ClassListResponse
from app.services.class_service import ClassService

@router.post(
    "/classes",
    response_model=ClassResponse,
    status_code=201,
    summary="Create Class",
)
async def create_class(
    body: ClassCreate,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    try:
        class_obj = await ClassService.create_class(db, body)
        from app.services.governance_service import GovernanceService
        admin_id, _ = current_user
        await GovernanceService.log_audit(
            db=db, action_type="CLASS_CREATED", actor_id=admin_id, actor_role="ADMIN",
            entity_type="Class", entity_id=str(class_obj.id), details={}
        )
        return ClassResponse.model_validate(class_obj)
    except Exception as e:
        from fastapi import HTTPException, status
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

@router.get(
    "/classes",
    response_model=ClassListResponse,
    summary="List Classes",
)
async def list_admin_classes(
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    from sqlalchemy import select
    from app.models.class_ import Class
    result = await db.execute(select(Class).order_by(Class.academic_year.desc(), Class.semester, Class.division))
    classes = result.scalars().all()
    return ClassListResponse(data=[ClassResponse.model_validate(c) for c in classes])

@router.get(
    "/classes/{class_id}",
    response_model=ClassResponse,
    summary="Get Class",
)
async def get_class(
    class_id: UUID,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    try:
        class_obj = await ClassService.get_class(db, class_id)
        return ClassResponse.model_validate(class_obj)
    except ValueError as e:
        from fastapi import HTTPException, status
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

@router.put(
    "/classes/{class_id}",
    response_model=ClassResponse,
    summary="Update Class",
)
async def update_class(
    class_id: UUID,
    body: ClassUpdate,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    try:
        class_obj = await ClassService.update_class(db, class_id, body)
        from app.services.governance_service import GovernanceService
        admin_id, _ = current_user
        await GovernanceService.log_audit(
            db=db, action_type="CLASS_UPDATED", actor_id=admin_id, actor_role="ADMIN",
            entity_type="Class", entity_id=str(class_id), details={}
        )
        return ClassResponse.model_validate(class_obj)
    except Exception as e:
        from fastapi import HTTPException, status
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

@router.delete(
    "/classes/{class_id}",
    status_code=204,
    summary="Delete Class",
)
async def delete_class(
    class_id: UUID,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    try:
        await ClassService.delete_class(db, class_id)
        from app.services.governance_service import GovernanceService
        admin_id, _ = current_user
        await GovernanceService.log_audit(
            db=db, action_type="CLASS_DELETED", actor_id=admin_id, actor_role="ADMIN",
            entity_type="Class", entity_id=str(class_id), details={}
        )
    except ValueError as e:
        from fastapi import HTTPException, status
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

@router.post(
    "/classes/bulk-delete",
    response_model=BulkDeleteResponse,
    summary="Bulk Delete Classes",
)
async def bulk_delete_classes(
    body: BulkDeleteRequest,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    from sqlalchemy.exc import IntegrityError
    from fastapi import HTTPException
    try:
        count = await AdminService.bulk_delete_classes(db, body.ids)
        return BulkDeleteResponse(deleted_count=count)
    except IntegrityError:
        raise HTTPException(status_code=400, detail="Cannot delete one or more selected classes because they are connected to existing students or faculty.")

@router.get(
    "/classes/{class_id}/students",
    response_model=StudentListResponse,
    summary="List Students in Class",
)
async def list_class_students(
    class_id: UUID,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    try:
        students = await ClassService.get_class_students(db, class_id)
        return StudentListResponse(data=[StudentOut.model_validate(s) for s in students], total=len(students))
    except ValueError as e:
        from fastapi import HTTPException, status
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

@router.post(
    "/classes/promote",
    response_model=BulkPromoteResponse,
    summary="Bulk Promote Students",
)
async def promote_students(
    body: BulkPromoteRequest,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    try:
        res = await ClassService.promote_students(db, body)
        if res.success and not body.dry_run:
            from app.services.governance_service import GovernanceService
            admin_id, _ = current_user
            await GovernanceService.log_audit(
                db=db, action_type="STUDENTS_PROMOTED", actor_id=admin_id, actor_role="ADMIN",
                entity_type="Class", entity_id=str(body.target_class_id), details={"count": res.eligible_count}
            )
        return res
    except ValueError as e:
        from fastapi import HTTPException, status
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

@router.post(
    "/academic-years/rollover",
    response_model=RolloverResponse,
    summary="Rollover Academic Year",
)
async def rollover_academic_year(
    body: RolloverRequest,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    try:
        res = await ClassService.rollover_academic_year(db, body)
        if res.success and not body.preview:
            from app.services.governance_service import GovernanceService
            admin_id, _ = current_user
            await GovernanceService.log_audit(
                db=db, action_type="ACADEMIC_YEAR_ROLLOVER", actor_id=admin_id, actor_role="ADMIN",
                entity_type="AcademicYear", entity_id=body.target_academic_year, details={"classes_created": res.classes_to_create}
            )
        return res
    except Exception as e:
        from fastapi import HTTPException, status
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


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
    department_id: Optional[UUID] = Query(None, description="Filter by department"),
    class_id: Optional[UUID] = Query(None, description="Filter by class"),
    search: Optional[str] = Query(None, description="Search by PRN, Name, or Email"),
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Return paginated list of students. Passwords are never exposed."""
    students, total = await AdminService.list_students(
        db=db, skip=skip, limit=limit, is_active=is_active,
        department_id=department_id, class_id=class_id, search=search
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
    faculty, temp_pwd = await AdminService.create_faculty(db=db, data=body)
    return CreateFacultyResponse(data=faculty, temporary_password=temp_pwd)


# ── GET /admin/faculty ────────────────────────────────

@router.get(
    "/faculty",
    response_model=FacultyListResponse,
    summary="List Faculty",
    description="List all faculty with optional pagination and search. Admin only.",
)
async def list_faculty(
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(100, ge=1, le=500, description="Max records to return"),
    is_active: Optional[bool] = Query(None, description="Filter by active status"),
    department_id: Optional[UUID] = Query(None, description="Filter by department"),
    search: Optional[str] = Query(None, description="Search by code, name, or email"),
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Return paginated list of faculty. Passwords are never exposed."""
    faculty_list, total = await AdminService.list_faculty(
        db=db, skip=skip, limit=limit, is_active=is_active, department_id=department_id, search=search
    )
    return FacultyListResponse(data=faculty_list, total=total)

@router.post(
    "/faculty/bulk-reset",
    response_model=BulkResetResponse,
    summary="Bulk Reset Faculty Passwords",
)
async def bulk_reset_faculty(
    body: BulkResetRequest,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    data = await AdminService.bulk_reset_faculty(db, body.user_ids)
    return BulkResetResponse(data=data)

@router.post(
    "/faculty/import",
    response_model=BulkImportResponse,
    summary="Bulk Import Faculty via CSV",
)
async def bulk_import_faculty(
    file: UploadFile = File(...),
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    content = await file.read()
    csv_content = content.decode("utf-8")
    result = await AdminService.bulk_import_faculty(db, csv_content)
    return BulkImportResponse(**result)

@router.post(
    "/faculty/bulk-delete",
    response_model=BulkDeleteResponse,
    summary="Bulk Delete Faculty",
)
async def bulk_delete_faculty(
    body: BulkDeleteRequest,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    from sqlalchemy.exc import IntegrityError
    from fastapi import HTTPException
    try:
        count = await AdminService.bulk_delete_faculty(db, body.ids)
        return BulkDeleteResponse(deleted_count=count)
    except IntegrityError:
        raise HTTPException(status_code=400, detail="Cannot delete one or more selected faculty members because they are connected to existing classes or subjects.")

@router.delete(
    "/faculty/{faculty_id}/subjects/{subject_id}",
    status_code=204,
    summary="Unassign Subject from Faculty",
)
async def unassign_faculty_subject(
    faculty_id: UUID,
    subject_id: UUID,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    try:
        await SubjectService.unassign_subject(db, faculty_id, subject_id)
    except ValueError as e:
        from fastapi import HTTPException, status
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

@router.post(
    "/sessions/bulk-delete",
    response_model=BulkDeleteResponse,
    summary="Bulk Delete Sessions",
)
async def bulk_delete_sessions(
    body: BulkDeleteRequest,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    from sqlalchemy.exc import IntegrityError
    try:
        count = await AdminService.bulk_delete_sessions(db, body.ids)
        return BulkDeleteResponse(deleted_count=count)
    except IntegrityError:
        raise HTTPException(status_code=400, detail="Cannot delete one or more selected sessions due to existing constraints.")

@router.post(
    "/system/factory-reset",
    response_model=FactoryResetResponse,
    summary="Factory Reset Database",
    description="Danger! Wipes all data except admin and department records.",
)
async def factory_reset(
    body: FactoryResetRequest,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    admin_id, admin_role = current_user
    # Verify the password
    from sqlalchemy import select
    from app.models.admin import Admin
    import bcrypt

    query = select(Admin).where(Admin.id == admin_id)
    result = await db.execute(query)
    admin_user = result.scalar_one_or_none()

    if not admin_user:
        raise HTTPException(status_code=404, detail="Admin not found")
        
    try:
        if not bcrypt.checkpw(body.password.encode("utf-8"), admin_user.password_hash.encode("utf-8")):
            raise HTTPException(status_code=401, detail="Incorrect password")
    except ValueError:
        # Invalid hash format
        raise HTTPException(status_code=401, detail="Incorrect password")

    # Proceed with factory reset
    await AdminService.factory_reset(db, admin_id)
    return FactoryResetResponse()

@router.put(
    "/faculty/{faculty_id}",
    response_model=FacultyOut,
    summary="Update Faculty",
)
async def update_faculty(
    faculty_id: UUID,
    body: UpdateFacultyRequest,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    try:
        return await AdminService.update_faculty(db, faculty_id, body)
    except ValueError as e:
        from fastapi import HTTPException, status
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

@router.post(
    "/faculty/{faculty_id}/reset-password",
    summary="Reset Faculty Password",
    description="Admin generates a new temporary password for a faculty and forces a password change.",
)
async def reset_faculty_password(
    faculty_id: UUID,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    try:
        temp_pwd = await AdminService.reset_faculty_password(db, faculty_id)
        from app.services.governance_service import GovernanceService
        admin_id, _ = current_user
        await GovernanceService.log_audit(
            db=db, action_type="FACULTY_PASSWORD_RESET", actor_id=admin_id, actor_role="ADMIN",
            entity_type="Faculty", entity_id=str(faculty_id), details={}
        )
        return {"success": True, "temporary_password": temp_pwd}
    except ValueError as e:
        from fastapi import HTTPException, status
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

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
    search: Optional[str] = Query(None, description="Search by Name, PRN, Roll No, or Device UUID"),
    department_id: Optional[UUID] = Query(None, description="Filter by department"),
    class_id: Optional[UUID] = Query(None, description="Filter by class"),
    status: Optional[str] = Query(None, description="Filter by status ('active' or 'revoked')"),
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    devices, total = await AdminService.get_registered_devices(
        db, skip=skip, limit=limit,
        search=search, department_id=department_id, class_id=class_id, status=status
    )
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

@router.post(
    '/users/{user_id}/force-reset-password',
    summary='Force Reset Password',
    description='Admin force resets a user password.',
)
async def admin_force_reset_password(
    user_id: UUID,
    body: AdminForcePasswordReset,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    from app.services.auth.password_service import PasswordService
    from app.core.exceptions import UserNotFoundError, InvalidTokenError
    from fastapi import HTTPException, status
    try:
        await PasswordService.admin_force_reset(db=db, user_id=user_id, role=body.role, new_password=body.new_password)
        return {"success": True, "message": f"Password forcibly reset for {body.role}."}
    except (UserNotFoundError, InvalidTokenError) as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=e.message)


@router.get(
    '/sessions/history',
    response_model=SessionHistoryPaginatedResponse,
    summary='Get Admin Session History',
)
async def get_admin_session_history(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: Optional[str] = Query(None, description="Search by Subject or Faculty Name"),
    faculty_id: Optional[UUID] = None,
    department_id: Optional[UUID] = None,
    semester: Optional[int] = None,
    class_id: Optional[UUID] = None,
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
        db=db, skip=skip, limit=page_size, search=search, faculty_id=faculty_id,
        department_id=department_id, semester=semester, class_id=class_id,
        classroom=classroom, status=status,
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

# ── Subject Management ────────────────────────────────

from app.schemas.subject import SubjectCreate, SubjectUpdate, SubjectOut, SubjectListResponse, FacultySubjectAssign, FacultySubjectOut, FacultySubjectListResponse
from app.schemas.governance import AuditLogListResponse, AuditLogResponse
from app.services.subject_service import SubjectService
from fastapi import HTTPException, status

@router.post(
    "/subjects",
    response_model=SubjectOut,
    status_code=201,
    summary="Create Subject",
)
async def create_subject(
    body: SubjectCreate,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    try:
        return await SubjectService.create_subject(db, body)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

@router.get(
    "/audit-logs",
    response_model=AuditLogListResponse,
    summary="Get Audit Logs",
)
async def get_audit_logs(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    actor_id: Optional[UUID] = Query(None),
    action_type: Optional[str] = Query(None),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    from app.services.governance_service import GovernanceService
    logs, total = await GovernanceService.get_audit_logs(
        db, skip=skip, limit=limit, actor_id=actor_id, action_type=action_type, 
        start_date=start_date, end_date=end_date
    )
    return AuditLogListResponse(
        data=[AuditLogResponse.from_orm(log) for log in logs],
        total=total,
        skip=skip,
        limit=limit
    )

# ── POST /admin/notifications ──────────────────────────────

@router.get(
    "/notifications",
    response_model=NotificationListResponse,
    summary="Get Institution-wide Notifications"
)
async def get_admin_notifications(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    type_filter: Optional[str] = Query(None),
    severity_filter: Optional[str] = Query(None),
    is_read: Optional[bool] = Query(None),
    date_from: Optional[datetime] = Query(None),
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Get notifications for the entire institution or for the admin specifically.
    For now, admins see all notifications they have generated, or system-wide events.
    Actually, we can omit user_id to get ALL notifications across the platform.
    """
    notifs, total = await NotificationService.get_notifications(
        db,
        user_id=None, # None means fetch ALL notifications
        skip=skip,
        limit=limit,
        type_filter=type_filter,
        severity_filter=severity_filter,
        is_read=is_read,
        date_from=date_from
    )
    # unread_count is specific to the admin user
    unread = await NotificationService.get_unread_count(db, current_user[0])
    
    from app.api.notifications.routes import NotificationResponse
    return NotificationListResponse(
        data=[NotificationResponse.from_orm(n) for n in notifs],
        total=total,
        unread_count=unread
    )

@router.get(
    "/subjects",
    response_model=SubjectListResponse,
    summary="List Subjects",
)
async def list_subjects(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    department_id: Optional[UUID] = Query(None, description="Filter by department"),
    search: Optional[str] = Query(None, description="Search by subject code or name"),
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    subjects, total = await SubjectService.get_subjects(
        db=db, skip=skip, limit=limit, department_id=department_id, search=search
    )
    return SubjectListResponse(data=subjects, total=total)

@router.put(
    "/subjects/{subject_id}",
    response_model=SubjectOut,
    summary="Update Subject",
)
async def update_subject(
    subject_id: UUID,
    body: SubjectUpdate,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    try:
        return await SubjectService.update_subject(db, subject_id, body)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

@router.delete(
    "/subjects/{subject_id}",
    status_code=204,
    summary="Delete Subject",
)
async def delete_subject(
    subject_id: UUID,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    try:
        await SubjectService.delete_subject(db, subject_id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

@router.post(
    "/subjects/bulk-delete",
    response_model=BulkDeleteResponse,
    summary="Bulk Delete Subjects",
)
async def bulk_delete_subjects(
    body: BulkDeleteRequest,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    from sqlalchemy.exc import IntegrityError
    from fastapi import HTTPException
    try:
        count = await AdminService.bulk_delete_subjects(db, body.ids)
        return BulkDeleteResponse(deleted_count=count)
    except IntegrityError:
        raise HTTPException(status_code=400, detail="Cannot delete one or more selected subjects because they are connected to existing data.")

@router.post(
    "/faculty/{faculty_id}/subjects",
    response_model=FacultySubjectOut,
    status_code=201,
    summary="Assign Subject to Faculty",
)
async def assign_faculty_subject(
    faculty_id: UUID,
    body: FacultySubjectAssign,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    try:
        return await SubjectService.assign_faculty_subject(db, faculty_id, body)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

@router.get(
    "/faculty/{faculty_id}/subjects",
    response_model=FacultySubjectListResponse,
    summary="List Subjects Assigned to Faculty",
)
async def list_faculty_subjects(
    faculty_id: UUID,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    assignments, total = await SubjectService.get_faculty_subjects(db, faculty_id)
    return FacultySubjectListResponse(data=assignments, total=total)

@router.delete(
    "/faculty/{faculty_id}/subjects/{subject_id}",
    status_code=204,
    summary="Remove Subject from Faculty",
)
async def remove_faculty_subject(
    faculty_id: UUID,
    subject_id: UUID,
    current_user: Tuple[UUID, str] = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    await SubjectService.remove_faculty_subject(db, faculty_id, subject_id)

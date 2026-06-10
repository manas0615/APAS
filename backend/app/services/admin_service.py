"""
APAS Backend — Admin Service Layer

Business logic for admin-controlled user management:
  - Create student (with bcrypt password hashing + duplicate PRN prevention)
  - Create faculty (with bcrypt password hashing + duplicate code prevention)
  - List students
  - List faculty

All operations require ADMIN role — enforced at the route level.
"""

from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import DuplicateResourceError
from app.core.logging import get_logger
from app.core.security import hash_password
from app.models.faculty import Faculty
from app.models.student import Student
from app.schemas.admin import (
    CreateFacultyRequest,
    CreateStudentRequest,
    FacultyOut,
    StudentOut,
)

logger = get_logger("apas.services.admin")


class AdminService:
    """Stateless admin service — requires an AsyncSession per call."""

    # ── Create Student ─────────────────────────────────

    @staticmethod
    async def create_student(
        db: AsyncSession,
        data: CreateStudentRequest,
    ) -> StudentOut:
        """
        Create a new student account.

        Steps:
          1. Check PRN is unique
          2. Check email is unique (if provided)
          3. Hash the password with bcrypt
          4. Insert record
          5. Return safe response (no password_hash)

        Raises:
            DuplicateResourceError: if PRN or email already exists
        """
        # 1. Check PRN uniqueness
        existing = await db.execute(
            select(Student).where(Student.prn == data.prn)
        )
        if existing.scalar_one_or_none() is not None:
            logger.warning(
                "Duplicate student PRN",
                extra={"prn": data.prn},
            )
            raise DuplicateResourceError(
                message=f"A student with PRN '{data.prn}' already exists"
            )

        # 2. Check email uniqueness (if provided)
        if data.email:
            existing_email = await db.execute(
                select(Student).where(Student.email == data.email)
            )
            if existing_email.scalar_one_or_none() is not None:
                raise DuplicateResourceError(
                    message=f"A student with email '{data.email}' already exists"
                )

        # 3. Hash password
        hashed = hash_password(data.password)

        # 4. Create record
        student = Student(
            prn=data.prn,
            full_name=data.full_name,
            email=data.email,
            password_hash=hashed,
            department_id=data.department_id,
            class_id=data.class_id,
            semester=data.semester,
            phone_number=data.phone_number,
            is_active=True,
        )
        db.add(student)
        await db.flush()
        await db.refresh(student)

        logger.info(
            "Student created",
            extra={"student_id": str(student.id), "prn": student.prn},
        )

        return StudentOut.model_validate(student)

    # ── Create Faculty ─────────────────────────────────

    @staticmethod
    async def create_faculty(
        db: AsyncSession,
        data: CreateFacultyRequest,
    ) -> FacultyOut:
        """
        Create a new faculty account.

        Steps:
          1. Check faculty_code is unique
          2. Check email is unique (if provided)
          3. Hash the password with bcrypt
          4. Insert record
          5. Return safe response (no password_hash)

        Raises:
            DuplicateResourceError: if faculty_code or email already exists
        """
        # 1. Check code uniqueness
        existing = await db.execute(
            select(Faculty).where(Faculty.faculty_code == data.faculty_code)
        )
        if existing.scalar_one_or_none() is not None:
            logger.warning(
                "Duplicate faculty code",
                extra={"faculty_code": data.faculty_code},
            )
            raise DuplicateResourceError(
                message=f"A faculty with code '{data.faculty_code}' already exists"
            )

        # 2. Check email uniqueness (if provided)
        if data.email:
            existing_email = await db.execute(
                select(Faculty).where(Faculty.email == data.email)
            )
            if existing_email.scalar_one_or_none() is not None:
                raise DuplicateResourceError(
                    message=f"A faculty with email '{data.email}' already exists"
                )

        # 3. Hash password
        hashed = hash_password(data.password)

        # 4. Create record
        faculty = Faculty(
            faculty_code=data.faculty_code,
            full_name=data.full_name,
            email=data.email,
            password_hash=hashed,
            department_id=data.department_id,
            is_active=True,
        )
        db.add(faculty)
        await db.flush()
        await db.refresh(faculty)

        logger.info(
            "Faculty created",
            extra={
                "faculty_id": str(faculty.id),
                "faculty_code": faculty.faculty_code,
            },
        )

        return FacultyOut.model_validate(faculty)

    # ── List Students ──────────────────────────────────

    @staticmethod
    async def list_students(
        db: AsyncSession,
        skip: int = 0,
        limit: int = 100,
        is_active: bool | None = None,
    ) -> tuple[list[StudentOut], int]:
        """
        List all students with optional pagination and active filter.

        Returns:
            Tuple of (list of StudentOut, total count)
        """
        query = select(Student).order_by(Student.created_at.desc())
        count_query = select(func.count()).select_from(Student)

        if is_active is not None:
            query = query.where(Student.is_active == is_active)
            count_query = count_query.where(Student.is_active == is_active)

        # Total count
        total_result = await db.execute(count_query)
        total = total_result.scalar() or 0

        # Paginated results
        query = query.offset(skip).limit(limit)
        result = await db.execute(query)
        students = result.scalars().all()

        return [StudentOut.model_validate(s) for s in students], total

    # ── List Faculty ───────────────────────────────────

    @staticmethod
    async def list_faculty(
        db: AsyncSession,
        skip: int = 0,
        limit: int = 100,
        is_active: bool | None = None,
    ) -> tuple[list[FacultyOut], int]:
        """
        List all faculty with optional pagination and active filter.

        Returns:
            Tuple of (list of FacultyOut, total count)
        """
        query = select(Faculty).order_by(Faculty.created_at.desc())
        count_query = select(func.count()).select_from(Faculty)

        if is_active is not None:
            query = query.where(Faculty.is_active == is_active)
            count_query = count_query.where(Faculty.is_active == is_active)

        # Total count
        total_result = await db.execute(count_query)
        total = total_result.scalar() or 0

        # Paginated results
        query = query.offset(skip).limit(limit)
        result = await db.execute(query)
        faculty_list = result.scalars().all()

        return [FacultyOut.model_validate(f) for f in faculty_list], total

    # ── Dashboard & Device Management ──────────────────

    @staticmethod
    async def get_dashboard_stats(db: AsyncSession) -> dict:
        """
        Aggregates dashboard metrics for the Admin.
        """
        from datetime import datetime, timezone
        from app.models.attendance_record import AttendanceRecord
        from app.models.attendance_session import AttendanceSession
        from app.models.device import DeviceRegistry

        # Total Students
        total_students = await db.scalar(select(func.count()).select_from(Student)) or 0
        
        # Total Faculty
        total_faculty = await db.scalar(select(func.count()).select_from(Faculty)) or 0
        
        # Active Sessions
        now = datetime.now(timezone.utc)
        active_sessions_query = select(func.count()).select_from(AttendanceSession).where(
            AttendanceSession.expires_at > now,
            AttendanceSession.is_locked == False  # noqa: E712
        )
        active_sessions = await db.scalar(active_sessions_query) or 0
        
        # Attendance Today
        today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        attendance_today = await db.scalar(
            select(func.count()).select_from(AttendanceRecord).where(AttendanceRecord.marked_at >= today_start)
        ) or 0
        
        # Registered Devices
        registered_devices = await db.scalar(
            select(func.count()).select_from(DeviceRegistry).where(DeviceRegistry.is_active == True) # noqa: E712
        ) or 0

        from app.models.fraud_log import FraudLog
        
        # Fraud Alerts (Today)
        fraud_alerts = await db.scalar(
            select(func.count()).select_from(FraudLog).where(FraudLog.logged_at >= today_start)
        ) or 0

        return {
            "total_students": total_students,
            "total_faculty": total_faculty,
            "active_sessions": active_sessions,
            "attendance_today": attendance_today,
            "fraud_alerts": fraud_alerts,
            "registered_devices": registered_devices,
        }

    @staticmethod
    async def get_registered_devices(
        db: AsyncSession, skip: int = 0, limit: int = 50
    ) -> tuple[list[dict], int]:
        """
        Returns registered devices along with student details.
        """
        from app.models.device import DeviceRegistry
        
        count_query = select(func.count()).select_from(DeviceRegistry)
        total = await db.scalar(count_query) or 0

        query = (
            select(DeviceRegistry, Student.prn, Student.full_name)
            .join(Student, DeviceRegistry.student_id == Student.id)
            .order_by(DeviceRegistry.registered_at.desc())
            .offset(skip)
            .limit(limit)
        )
        result = await db.execute(query)
        rows = result.all()

        formatted_devices = [
            {
                "id": device.id,
                "student_id": device.student_id,
                "student_prn": prn,
                "student_name": name,
                "device_uuid": device.device_uuid,
                "platform": device.platform,
                "is_active": device.is_active,
                "registered_at": device.registered_at,
                "last_used_at": device.last_used_at,
            }
            for device, prn, name in rows
        ]

        return formatted_devices, total

    @staticmethod
    async def revoke_device(db: AsyncSession, device_id: UUID, admin_id: UUID) -> None:
        """
        Soft-revokes a device.
        """
        from datetime import datetime, timezone
        from app.models.device import DeviceRegistry
        
        result = await db.execute(select(DeviceRegistry).where(DeviceRegistry.id == device_id))
        device = result.scalar_one_or_none()
        
        if not device:
            raise ValueError("Device not found")
            
        device.is_active = False
        device.revoked_at = datetime.now(timezone.utc)
        device.revoked_by = admin_id
        await db.flush()

    @staticmethod
    async def restore_device(db: AsyncSession, device_id: UUID, admin_id: UUID) -> None:
        """
        Restores a revoked device.
        """
        from datetime import datetime, timezone
        from app.models.device import DeviceRegistry
        
        result = await db.execute(select(DeviceRegistry).where(DeviceRegistry.id == device_id))
        device = result.scalar_one_or_none()
        
        if not device:
            raise ValueError("Device not found")
            
        device.is_active = True
        device.restored_at = datetime.now(timezone.utc)
        device.restored_by = admin_id
        await db.flush()

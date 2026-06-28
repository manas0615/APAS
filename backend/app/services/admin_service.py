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
from app.core.security import generate_temporary_password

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
        5. Return a tuple of (safe_student_response, temporary_password)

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

        # 3. Generate and hash temporary password
        temporary_password = generate_temporary_password()
        hashed = hash_password(temporary_password)

        # 4. Create record
        student = Student(
            prn=data.prn,
            roll_number=data.roll_number,
            full_name=data.full_name,
            email=data.email,
            password_hash=hashed,
            department_id=data.department_id,
            class_id=data.class_id,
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

        return StudentOut.model_validate(student), temporary_password

    # ── Update Student ─────────────────────────────────

    @staticmethod
    async def update_student(
        db: AsyncSession,
        student_id: UUID,
        data: "UpdateStudentRequest",
    ) -> StudentOut:
        """
        Update a student account.
        """
        student = await db.scalar(select(Student).where(Student.id == student_id))
        if not student:
            raise ValueError("Student not found")

        if data.email and data.email != student.email:
            existing_email = await db.scalar(select(Student).where(Student.email == data.email))
            if existing_email:
                raise DuplicateResourceError(f"A student with email '{data.email}' already exists")

        if data.class_id is not None:
            student.class_id = data.class_id
        if data.department_id is not None:
            student.department_id = data.department_id
        if data.phone_number is not None:
            student.phone_number = data.phone_number
        if data.email is not None:
            student.email = data.email
        if data.full_name is not None:
            student.full_name = data.full_name
        if data.roll_number is not None:
            student.roll_number = data.roll_number
        if data.is_active is not None:
            student.is_active = data.is_active

        await db.flush()
        await db.refresh(student)

        logger.info(
            "Student updated",
            extra={"student_id": str(student.id), "prn": student.prn},
        )

        return StudentOut.model_validate(student)

    # ── Create Faculty ─────────────────────────────────

    @staticmethod
    async def create_faculty(
        db: AsyncSession,
        data: CreateFacultyRequest,
    ) -> tuple[FacultyOut, str]:
        """
        Create a new faculty account.

        Steps:
          1. Check faculty_code is unique
          2. Check email is unique (if provided)
          3. Hash the password with bcrypt
          4. Insert record
          5. Return a tuple of (safe_faculty_response, temporary_password)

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

        # 3. Generate and hash temporary password
        temporary_password = generate_temporary_password()
        hashed = hash_password(temporary_password)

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

        return FacultyOut.model_validate(faculty), temporary_password

    # ── List Students ──────────────────────────────────

    @staticmethod
    async def list_students(
        db: AsyncSession,
        skip: int = 0,
        limit: int = 100,
        is_active: bool | None = None,
        department_id: UUID | None = None,
        class_id: UUID | None = None,
        search: str | None = None,
    ) -> tuple[list[StudentOut], int]:
        """
        List all students with optional pagination and filters.

        Returns:
            Tuple of (list of StudentOut, total count)
        """
        from sqlalchemy import or_

        query = select(Student).order_by(Student.created_at.desc())
        count_query = select(func.count()).select_from(Student)

        if is_active is not None:
            query = query.where(Student.is_active == is_active)
            count_query = count_query.where(Student.is_active == is_active)
        
        if department_id is not None:
            query = query.where(Student.department_id == department_id)
            count_query = count_query.where(Student.department_id == department_id)
            
        if class_id is not None:
            query = query.where(Student.class_id == class_id)
            count_query = count_query.where(Student.class_id == class_id)
            
        if search:
            search_pattern = f"%{search}%"
            search_condition = or_(
                Student.prn.ilike(search_pattern),
                Student.full_name.ilike(search_pattern),
                Student.email.ilike(search_pattern)
            )
            query = query.where(search_condition)
            count_query = count_query.where(search_condition)

        # Total count
        total_result = await db.execute(count_query)
        total = total_result.scalar() or 0

        # Paginated results
        query = query.offset(skip).limit(limit)
        result = await db.execute(query)
        students = result.scalars().all()

        return [StudentOut.model_validate(s) for s in students], total

    @staticmethod
    async def update_faculty(
        db: AsyncSession,
        faculty_id: UUID,
        data: "UpdateFacultyRequest",
    ) -> FacultyOut:
        """
        Update a faculty account.
        """
        faculty = await db.scalar(select(Faculty).where(Faculty.id == faculty_id))
        if not faculty:
            raise ValueError("Faculty not found")

        if data.email and data.email != faculty.email:
            existing_email = await db.scalar(select(Faculty).where(Faculty.email == data.email))
            if existing_email:
                raise DuplicateResourceError(f"A faculty with email '{data.email}' already exists")

        if data.full_name is not None:
            faculty.full_name = data.full_name
        if data.department_id is not None:
            faculty.department_id = data.department_id
        if data.email is not None:
            faculty.email = data.email
        if data.is_active is not None:
            faculty.is_active = data.is_active

        await db.flush()
        await db.refresh(faculty)

        logger.info(
            "Faculty updated",
            extra={"faculty_id": str(faculty.id), "faculty_code": faculty.faculty_code},
        )

        return FacultyOut.model_validate(faculty)

    # ── Reset Passwords ────────────────────────────────

    @staticmethod
    async def reset_student_password(
        db: AsyncSession,
        student_id: UUID,
    ) -> str:
        """
        Reset a student's password to a temporary secure password.
        Returns the temporary password ONCE.
        """
        student = await db.scalar(select(Student).where(Student.id == student_id))
        if not student:
            raise ValueError("Student not found")

        temporary_password = generate_temporary_password()
        student.password_hash = hash_password(temporary_password)
        student.force_password_change = True
        student.failed_login_attempts = 0
        student.locked_until = None

        await db.flush()
        
        logger.info("Student password reset by admin", extra={"student_id": str(student.id)})
        return temporary_password

    @staticmethod
    async def reset_faculty_password(
        db: AsyncSession,
        faculty_id: UUID,
    ) -> str:
        """
        Reset a faculty's password to a temporary secure password.
        Returns the temporary password ONCE.
        """
        faculty = await db.scalar(select(Faculty).where(Faculty.id == faculty_id))
        if not faculty:
            raise ValueError("Faculty not found")

        temporary_password = generate_temporary_password()
        faculty.password_hash = hash_password(temporary_password)
        faculty.force_password_change = True
        faculty.failed_login_attempts = 0
        faculty.locked_until = None

        await db.flush()

        logger.info("Faculty password reset by admin", extra={"faculty_id": str(faculty.id)})
        return temporary_password

    # ── Bulk Operations ────────────────────────────────
    
    @staticmethod
    async def bulk_reset_students(db: AsyncSession, student_ids: list[UUID]) -> list[dict]:
        data = []
        for sid in student_ids:
            student = await db.scalar(select(Student).where(Student.id == sid))
            if student:
                temp_pwd = generate_temporary_password()
                student.password_hash = hash_password(temp_pwd)
                student.force_password_change = True
                student.failed_login_attempts = 0
                student.locked_until = None
                data.append({"name": student.full_name, "identifier": student.prn, "temporary_password": temp_pwd})
        await db.flush()
        return data

    @staticmethod
    async def bulk_reset_faculty(db: AsyncSession, faculty_ids: list[UUID]) -> list[dict]:
        data = []
        for fid in faculty_ids:
            faculty = await db.scalar(select(Faculty).where(Faculty.id == fid))
            if faculty:
                temp_pwd = generate_temporary_password()
                faculty.password_hash = hash_password(temp_pwd)
                faculty.force_password_change = True
                faculty.failed_login_attempts = 0
                faculty.locked_until = None
                data.append({"name": faculty.full_name, "identifier": faculty.faculty_code, "temporary_password": temp_pwd})
        await db.flush()
        return data

    @staticmethod
    async def bulk_delete_students(db: AsyncSession, ids: list[UUID]) -> int:
        from sqlalchemy import delete
        result = await db.execute(delete(Student).where(Student.id.in_(ids)))
        await db.commit()
        return result.rowcount

    @staticmethod
    async def bulk_delete_faculty(db: AsyncSession, ids: list[UUID]) -> int:
        from sqlalchemy import delete
        result = await db.execute(delete(Faculty).where(Faculty.id.in_(ids)))
        await db.commit()
        return result.rowcount

    @staticmethod
    async def bulk_delete_classes(db: AsyncSession, ids: list[UUID]) -> int:
        from sqlalchemy import delete
        from app.models.class_ import Class
        result = await db.execute(delete(Class).where(Class.id.in_(ids)))
        await db.commit()
        return result.rowcount

    @staticmethod
    async def bulk_delete_subjects(db: AsyncSession, ids: list[UUID]) -> int:
        from sqlalchemy import delete
        from app.models.subject import Subject
        result = await db.execute(delete(Subject).where(Subject.id.in_(ids)))
        await db.commit()
        return result.rowcount

    @staticmethod
    async def bulk_delete_sessions(db: AsyncSession, ids: list[UUID]) -> int:
        from sqlalchemy import delete
        from app.models.attendance_session import AttendanceSession
        result = await db.execute(delete(AttendanceSession).where(AttendanceSession.id.in_(ids)))
        await db.commit()
        return result.rowcount

    @staticmethod
    async def factory_reset(db: AsyncSession, admin_id: UUID) -> None:
        """
        Wipes ALL data except Admins and Departments.
        Logs the audit event.
        """
        import logging
        from sqlalchemy import text
        logger = logging.getLogger(__name__)

        # Truncate all tables except admin and departments
        tables_to_truncate = [
            "audit_logs",
            "attendance_records",
            "attendance_sessions",
            "device_registry",
            "faculty_subjects",
            "subjects",
            "classes",
            "students",
            "faculty"
        ]

        logger.warning(f"FACTORY RESET initiated by admin {admin_id}")

        for table in tables_to_truncate:
            await db.execute(text(f"TRUNCATE TABLE {table} CASCADE;"))
            
        await db.commit()

        # Log this catastrophic event
        from app.services.governance_service import GovernanceService
        await GovernanceService.log_audit(
            db=db,
            action_type="FACTORY_RESET",
            actor_id=admin_id,
            actor_role="ADMIN",
            entity_type="System",
            entity_id="ALL",
            details={"warning": "All operational data was permanently deleted."}
        )

    @staticmethod
    async def bulk_import_students(db: AsyncSession, csv_content: str) -> dict:
        import csv
        import io
        from app.models.department import Department
        from app.models.class_ import Class

        reader = csv.DictReader(io.StringIO(csv_content))
        
        imported_count = 0
        failed_count = 0
        errors = []
        data = []

        dept_result = await db.execute(select(Department))
        dept_map = {d.name.lower(): d.id for d in dept_result.scalars().all()}
        
        class_result = await db.execute(select(Class))
        class_map = {f"{c.department_id}_{c.academic_year}_{c.semester}_{c.division}".lower(): c.id for c in class_result.scalars().all()}

        for i, row in enumerate(reader, start=2):
            try:
                roll_number = row.get("roll_number", "").strip() or None
                prn = row.get("prn", "").strip()
                full_name = row.get("full_name", "").strip()
                email = row.get("email", "").strip() or None
                phone_number = row.get("phone_number", "").strip() or None
                dept_name = row.get("department_name", "").strip()
                sem = row.get("semester", "").strip()
                div = row.get("division", "").strip()
                ay = row.get("academic_year", "").strip()

                if not prn or not full_name:
                    failed_count += 1
                    errors.append(f"Row {i}: Missing required fields (prn, full_name)")
                    continue

                existing = await db.execute(select(Student).where(Student.prn == prn))
                if existing.scalar_one_or_none():
                    failed_count += 1
                    errors.append(f"Row {i}: PRN '{prn}' already exists")
                    continue
                
                if email:
                    existing_email = await db.execute(select(Student).where(Student.email == email))
                    if existing_email.scalar_one_or_none():
                        failed_count += 1
                        errors.append(f"Row {i}: Email '{email}' already exists")
                        continue

                # ── STRICT VALIDATION: Department ──
                if not dept_name:
                    failed_count += 1
                    errors.append(f"Row {i}: Department name is required. Please provide a valid department_name.")
                    continue
                dept_id = dept_map.get(dept_name.lower())
                if not dept_id:
                    failed_count += 1
                    errors.append(
                        f"Row {i}: Department '{dept_name}' not found. "
                        f"Please create this department first in Academic Management → Departments."
                    )
                    continue

                # ── STRICT VALIDATION: Class ──
                if not ay or not sem or not div:
                    failed_count += 1
                    errors.append(
                        f"Row {i}: All class fields are required (semester, division, academic_year). "
                        f"Provided: Semester='{sem}', Division='{div}', Academic Year='{ay}'."
                    )
                    continue
                class_key = f"{dept_id}_{ay}_{sem}_{div}".lower()
                class_id = class_map.get(class_key)
                if not class_id:
                    failed_count += 1
                    errors.append(
                        f"Row {i}: No matching class found for "
                        f"Department: {dept_name}, Semester: {sem}, Division: {div}, Academic Year: {ay}. "
                        f"Please create this class first in Academic Management → Classes."
                    )
                    continue

                from app.schemas.admin import CreateStudentRequest
                from pydantic import ValidationError
                try:
                    CreateStudentRequest(
                        prn=prn,
                        roll_number=roll_number,
                        full_name=full_name,
                        email=email,
                        department_id=dept_id,
                        class_id=class_id,
                        phone_number=phone_number
                    )
                except ValidationError as ve:
                    failed_count += 1
                    err_msgs = [f"{e['loc'][0]}: {e['msg']}" for e in ve.errors()]
                    errors.append(f"Row {i} validation failed: {', '.join(err_msgs)}")
                    continue

                temp_pwd = generate_temporary_password()
                hashed = hash_password(temp_pwd)

                student = Student(
                    prn=prn, roll_number=roll_number, full_name=full_name, email=email, phone_number=phone_number,
                    department_id=dept_id, class_id=class_id, password_hash=hashed, is_active=True
                )
                db.add(student)
                imported_count += 1
                data.append({"name": full_name, "identifier": prn, "temporary_password": temp_pwd})

            except Exception as e:
                failed_count += 1
                errors.append(f"Row {i}: Unexpected error: {str(e)}")

        if imported_count > 0:
            await db.flush()

        return {"imported_count": imported_count, "failed_count": failed_count, "errors": errors, "data": data}

    @staticmethod
    async def bulk_import_faculty(db: AsyncSession, csv_content: str) -> dict:
        import csv
        import io
        from app.models.department import Department

        reader = csv.DictReader(io.StringIO(csv_content))
        
        imported_count = 0
        failed_count = 0
        errors = []
        data = []

        dept_result = await db.execute(select(Department))
        dept_map = {d.name.lower(): d.id for d in dept_result.scalars().all()}

        for i, row in enumerate(reader, start=2):
            try:
                code = row.get("faculty_code", "").strip()
                full_name = row.get("full_name", "").strip()
                email = row.get("email", "").strip() or None
                dept_name = row.get("department_name", "").strip()

                if not code or not full_name:
                    failed_count += 1
                    errors.append(f"Row {i}: Missing required fields (faculty_code, full_name)")
                    continue

                existing = await db.execute(select(Faculty).where(Faculty.faculty_code == code))
                if existing.scalar_one_or_none():
                    failed_count += 1
                    errors.append(f"Row {i}: Faculty Code '{code}' already exists")
                    continue
                
                if email:
                    existing_email = await db.execute(select(Faculty).where(Faculty.email == email))
                    if existing_email.scalar_one_or_none():
                        failed_count += 1
                        errors.append(f"Row {i}: Email '{email}' already exists")
                        continue

                # ── STRICT VALIDATION: Department ──
                if not dept_name:
                    failed_count += 1
                    errors.append(f"Row {i}: Department name is required. Please provide a valid department_name.")
                    continue
                dept_id = dept_map.get(dept_name.lower())
                if not dept_id:
                    failed_count += 1
                    errors.append(
                        f"Row {i}: Department '{dept_name}' not found. "
                        f"Please create this department first in Academic Management → Departments."
                    )
                    continue

                temp_pwd = generate_temporary_password()
                hashed = hash_password(temp_pwd)

                faculty = Faculty(
                    faculty_code=code, full_name=full_name, email=email,
                    department_id=dept_id, password_hash=hashed, is_active=True
                )
                db.add(faculty)
                imported_count += 1
                data.append({"name": full_name, "identifier": code, "temporary_password": temp_pwd})

            except Exception as e:
                failed_count += 1
                errors.append(f"Row {i}: Unexpected error: {str(e)}")

        if imported_count > 0:
            await db.flush()

        return {"imported_count": imported_count, "failed_count": failed_count, "errors": errors, "data": data}

    # ── List Faculty ───────────────────────────────────

    @staticmethod
    async def list_faculty(
        db: AsyncSession,
        skip: int = 0,
        limit: int = 100,
        is_active: bool | None = None,
        department_id: UUID | None = None,
        search: str | None = None,
    ) -> tuple[list[FacultyOut], int]:
        """
        List all faculty with optional pagination, active filter, and search.

        Returns:
            Tuple of (list of FacultyOut, total count)
        """
        from sqlalchemy import or_
        query = select(Faculty).order_by(Faculty.created_at.desc())
        count_query = select(func.count()).select_from(Faculty)

        if is_active is not None:
            query = query.where(Faculty.is_active == is_active)
            count_query = count_query.where(Faculty.is_active == is_active)

        if department_id is not None:
            query = query.where(Faculty.department_id == department_id)
            count_query = count_query.where(Faculty.department_id == department_id)

        if search:
            search_pattern = f"%{search}%"
            search_condition = or_(
                Faculty.faculty_code.ilike(search_pattern),
                Faculty.full_name.ilike(search_pattern),
                Faculty.email.ilike(search_pattern)
            )
            query = query.where(search_condition)
            count_query = count_query.where(search_condition)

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
        from app.models.early_warning import EarlyWarningAlert
        
        # Fraud Alerts (Today)
        fraud_alerts = await db.scalar(
            select(func.count()).select_from(FraudLog).where(FraudLog.logged_at >= today_start)
        ) or 0

        # Early Warnings (Active)
        early_warnings = await db.scalar(
            select(func.count()).select_from(EarlyWarningAlert).where(EarlyWarningAlert.is_resolved == False) # noqa: E712
        ) or 0

        return {
            "total_students": total_students,
            "total_faculty": total_faculty,
            "active_sessions": active_sessions,
            "attendance_today": attendance_today,
            "fraud_alerts": fraud_alerts,
            "registered_devices": registered_devices,
            "early_warnings": early_warnings,
        }

    @staticmethod
    async def get_registered_devices(
        db: AsyncSession, skip: int = 0, limit: int = 50,
        search: str | None = None,
        department_id: UUID | None = None,
        class_id: UUID | None = None,
        status: str | None = None,
    ) -> tuple[list[dict], int]:
        """
        Returns registered devices along with student details.
        """
        from app.models.device import DeviceRegistry
        from app.models.class_ import Class
        from app.models.department import Department
        from sqlalchemy import or_

        base_query = (
            select(DeviceRegistry, Student.prn, Student.full_name, Student.roll_number, Class.semester, Class.division, Department.name.label("department_name"))
            .join(Student, DeviceRegistry.student_id == Student.id)
            .outerjoin(Class, Student.class_id == Class.id)
            .outerjoin(Department, Student.department_id == Department.id)
        )
        
        count_base = (
            select(func.count(DeviceRegistry.id))
            .join(Student, DeviceRegistry.student_id == Student.id)
            .outerjoin(Class, Student.class_id == Class.id)
            .outerjoin(Department, Student.department_id == Department.id)
        )

        if search:
            search_pattern = f"%{search}%"
            search_filter = or_(
                Student.full_name.ilike(search_pattern),
                Student.prn.ilike(search_pattern),
                Student.roll_number.ilike(search_pattern),
                DeviceRegistry.device_uuid.ilike(search_pattern)
            )
            base_query = base_query.where(search_filter)
            count_base = count_base.where(search_filter)
            
        if department_id:
            base_query = base_query.where(Student.department_id == department_id)
            count_base = count_base.where(Student.department_id == department_id)
            
        if class_id:
            base_query = base_query.where(Student.class_id == class_id)
            count_base = count_base.where(Student.class_id == class_id)
            
        if status == 'active':
            base_query = base_query.where(DeviceRegistry.is_active == True)
            count_base = count_base.where(DeviceRegistry.is_active == True)
        elif status == 'revoked':
            base_query = base_query.where(DeviceRegistry.is_active == False)
            count_base = count_base.where(DeviceRegistry.is_active == False)

        total = await db.scalar(count_base) or 0

        query = base_query.order_by(DeviceRegistry.registered_at.desc()).offset(skip).limit(limit)
        result = await db.execute(query)
        rows = result.all()

        formatted_devices = [
            {
                "id": device.id,
                "student_id": device.student_id,
                "student_prn": prn,
                "student_name": name,
                "roll_number": roll_number,
                "class_name": f"{semester} - {division}" if division and str(division).lower() != "none" else str(semester) if semester else None,
                "department_name": department_name,
                "device_uuid": device.device_uuid,
                "platform": device.platform,
                "is_active": device.is_active,
                "registered_at": device.registered_at,
                "last_used_at": device.last_used_at,
            }
            for device, prn, name, roll_number, semester, division, department_name in rows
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
        await db.commit()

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
        await db.commit()

    @staticmethod
    async def get_enrollment_buckets(db: AsyncSession, department_id: UUID | None, semester: int | None):
        from app.models.subject import Subject
        query = select(Subject).where(Subject.is_active == True)
        if department_id:
            query = query.where(Subject.department_id == department_id)
        if semester is not None:
            query = query.where(Subject.semester == semester)
        
        query = query.order_by(Subject.subject_name)
        result = await db.execute(query)
        subjects = result.scalars().all()
        
        return [
            {
                "id": s.id,
                "subject_code": s.subject_code,
                "subject_name": s.subject_name,
                "subject_type": s.subject_type.value if hasattr(s.subject_type, 'value') else s.subject_type,
                "credits": s.credits
            }
            for s in subjects
        ]

    @staticmethod
    async def bulk_assign_enrollments(db: AsyncSession, data, admin_id: UUID) -> int:
        from app.models.student_enrollment import StudentEnrollment
        from datetime import datetime, timezone
        from sqlalchemy.dialects.postgresql import insert
        import uuid
        
        now = datetime.now(timezone.utc)
        
        values = []
        for student_id in data.student_ids:
            for subject_id in data.subject_ids:
                values.append({
                    "id": uuid.uuid4(),
                    "student_id": student_id,
                    "subject_id": subject_id,
                    "enrollment_type": data.enrollment_type,
                    "academic_year": data.academic_year,
                    "semester_at_enrollment": data.semester_at_enrollment,
                    "is_active": True,
                    "assigned_by": admin_id,
                    "assigned_at": now,
                })
        
        if not values:
            return 0
            
        chunk_size = 500
        total_inserted = 0
        for i in range(0, len(values), chunk_size):
            chunk = values[i:i + chunk_size]
            stmt = insert(StudentEnrollment).values(chunk)
            stmt = stmt.on_conflict_do_update(
                index_elements=[
                    StudentEnrollment.student_id, 
                    StudentEnrollment.subject_id, 
                    StudentEnrollment.academic_year, 
                    StudentEnrollment.semester_at_enrollment
                ],
                set_={
                    "is_active": True,
                    "enrollment_type": stmt.excluded.enrollment_type,
                    "assigned_by": stmt.excluded.assigned_by,
                    "assigned_at": stmt.excluded.assigned_at
                }
            )
            await db.execute(stmt)
            total_inserted += len(chunk)
            
        await db.flush()
        return total_inserted

    @staticmethod
    async def deactivate_enrollment(db: AsyncSession, enrollment_id: UUID, admin_id: UUID) -> None:
        from app.models.student_enrollment import StudentEnrollment
        from datetime import datetime, timezone
        
        enrollment = await db.scalar(select(StudentEnrollment).where(StudentEnrollment.id == enrollment_id))
        if not enrollment:
            raise ValueError("Enrollment not found")
            
        enrollment.is_active = False
        enrollment.deactivated_by = admin_id
        enrollment.deactivated_at = datetime.now(timezone.utc)
        await db.flush()

    @staticmethod
    async def activate_enrollment(db: AsyncSession, enrollment_id: UUID, admin_id: UUID) -> None:
        from app.models.student_enrollment import StudentEnrollment
        from datetime import datetime, timezone
        
        enrollment = await db.scalar(select(StudentEnrollment).where(StudentEnrollment.id == enrollment_id))
        if not enrollment:
            raise ValueError("Enrollment not found")
            
        enrollment.is_active = True
        enrollment.deactivated_by = None
        enrollment.deactivated_at = None
        await db.flush()

    @staticmethod
    async def get_global_enrollments(db: AsyncSession, skip: int = 0, limit: int = 100):
        from app.models.student_enrollment import StudentEnrollment
        from app.models.student import Student
        from app.models.subject import Subject
        from sqlalchemy import func
        from sqlalchemy.orm import joinedload
        
        # Get total count
        total = await db.scalar(select(func.count(StudentEnrollment.id)))
        
        # Get data with related entities
        q = select(StudentEnrollment)\
            .options(joinedload(StudentEnrollment.student), joinedload(StudentEnrollment.subject))\
            .order_by(StudentEnrollment.created_at.desc())\
            .offset(skip).limit(limit)
            
        result = await db.execute(q)
        enrollments = result.scalars().all()
        
        return {
            "total": total,
            "items": [
                {
                    "id": enr.id,
                    "student_name": enr.student.full_name if enr.student else "Unknown",
                    "student_prn": enr.student.prn if enr.student else "Unknown",
                    "subject_name": enr.subject.subject_name if enr.subject else "Unknown",
                    "subject_code": enr.subject.subject_code if enr.subject else "Unknown",
                    "enrollment_type": enr.enrollment_type,
                    "academic_year": enr.academic_year,
                    "semester_at_enrollment": enr.semester_at_enrollment,
                    "is_active": enr.is_active,
                    "assigned_at": enr.assigned_at
                } for enr in enrollments
            ]
        }

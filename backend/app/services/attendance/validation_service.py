from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException

from app.core.config import get_settings
from app.models.attendance_session import AttendanceSession
from app.models.device import DeviceRegistry
from app.models.student import Student
from app.models.class_ import Class
from app.models.attendance_record import AttendanceRecord
from app.schemas.attendance import MarkAttendanceRequest
from app.utils.attendance_token import validate_attendance_token

from app.core.exceptions import (
    AttendanceTokenExpiredError,
    DeviceMismatchError,
    DuplicateAttendanceError,
    InvalidAttendanceMethodError,
    SessionExpiredError,
    SessionNotFoundError,
    AcademicAuthorizationError,
)
from .fraud_service import FraudService

settings = get_settings()

class ValidationService:
    @staticmethod
    async def validate_attendance(
        db: AsyncSession,
        student_id: UUID,
        data: MarkAttendanceRequest,
    ) -> AttendanceSession:
        
        # 1. Session Validation
        result = await db.execute(
            select(AttendanceSession).where(
                AttendanceSession.id == data.session_id,
            )
        )
        session = result.scalar_one_or_none()

        if session is None:
            await FraudService.log_fraud(
                db, student_id, None,
                "INVALID_SESSION", "Attendance attempted on non-existent session",
                data.device_uuid,
            )
            raise SessionNotFoundError()

        if session.is_locked:
            raise HTTPException(status_code=403, detail="SESSION_LOCKED")

        now = datetime.now(timezone.utc)
        if not session.is_active or now >= session.expires_at:
            if session.is_active and now >= session.expires_at:
                session.is_active = False
                session.ended_at = now
                await db.flush()

            await FraudService.log_fraud(
                db, student_id, session.id,
                "INVALID_SESSION", "Attendance attempted on expired/inactive session",
                data.device_uuid,
            )
            raise SessionExpiredError()

        # 2. Device Validation
        device_result = await db.execute(
            select(DeviceRegistry).where(
                DeviceRegistry.student_id == student_id,
                DeviceRegistry.is_active == True,
            )
        )
        active_device = device_result.scalar_one_or_none()
        expected_uuid = active_device.device_uuid if active_device else 'none'
        
        if active_device is None or active_device.device_uuid != data.device_uuid:
            await FraudService.log_fraud(
                db, student_id, session.id,
                "DEVICE_MISMATCH",
                f"Device mismatch: expected={expected_uuid}, received={data.device_uuid}",
                data.device_uuid,
            )
            if not settings.DEBUG_ALLOW_DEVICE_MISMATCH:
                raise DeviceMismatchError(
                    message="Device Verification Failed. Contact your institution administrator.",
                    details={"expected_device": expected_uuid, "received_device": data.device_uuid}
                )

        # 3. Token Validation
        if not validate_attendance_token(token=data.attendance_token, session_id=session.id, tolerance_buckets=1):
            await FraudService.log_fraud(
                db, student_id, session.id,
                "EXPIRED_TOKEN", "Invalid or expired attendance token submitted",
                data.device_uuid,
            )
            raise AttendanceTokenExpiredError()

        # 4. Method Validation
        allowed = [m.strip().upper() for m in session.allowed_methods.split(",")]
        method_upper = data.attendance_method.upper()
        if method_upper not in allowed:
            await FraudService.log_fraud(
                db, student_id, session.id,
                "INVALID_METHOD",
                f"Method '{data.attendance_method}' not allowed. Allowed: {allowed}",
                data.device_uuid,
            )
            raise InvalidAttendanceMethodError(
                message=f"Attendance method '{data.attendance_method}' is not allowed for this session"
            )

        # 5. Duplicate Prevention
        existing_record = await db.execute(
            select(AttendanceRecord).where(
                AttendanceRecord.session_id == session.id,
                AttendanceRecord.student_id == student_id,
            )
        )
        if existing_record.scalar_one_or_none() is not None:
            await FraudService.log_fraud(
                db, student_id, session.id,
                "DUPLICATE_ATTEMPT", "Student attempted duplicate attendance",
                data.device_uuid,
            )
            raise DuplicateAttendanceError()

        # 6. Academic Authorization
        student_result = await db.execute(select(Student).where(Student.id == student_id))
        student = student_result.scalar_one_or_none()
        
        if not student:
            await FraudService.log_fraud(db, student_id, session.id, "ACADEMIC_AUTHORIZATION_FAILURE", "Student record not found", data.device_uuid)
            raise AcademicAuthorizationError(message="Student record not found")
            
        if not student.is_active:
            await FraudService.log_fraud(db, student_id, session.id, "ACADEMIC_AUTHORIZATION_FAILURE", "Inactive student", data.device_uuid)
            raise AcademicAuthorizationError(message="Your account is inactive. Contact administration.")
            
        # 6a. Check StudentEnrollment
        from app.models.student_enrollment import StudentEnrollment
        enrollment_result = await db.execute(
            select(StudentEnrollment).where(
                StudentEnrollment.student_id == student_id,
                StudentEnrollment.subject_id == session.subject_id,
                StudentEnrollment.is_active == True
            )
        )
        enrollment = enrollment_result.scalar_one_or_none()
        
        if not enrollment:
            await FraudService.log_fraud(db, student_id, session.id, "ACADEMIC_AUTHORIZATION_FAILURE", "Student not enrolled in subject", data.device_uuid)
            raise AcademicAuthorizationError(message="You are not enrolled in this subject.")

        # 6b. Department Validation based on Subject Type and Enrollment Type
        from app.models.subject import Subject
        subject = await db.scalar(select(Subject).where(Subject.id == session.subject_id))
        
        if subject:
            subj_type = subject.subject_type.value if hasattr(subject.subject_type, 'value') else subject.subject_type
            enr_type = enrollment.enrollment_type.value if hasattr(enrollment.enrollment_type, 'value') else enrollment.enrollment_type
            
            # If the subject is CORE/ELECTIVE AND the enrollment is REGULAR/ELECTIVE, enforce department check.
            # If it is BACKLOG, REPEATER, OPEN_ELECTIVE, HONORS, or MINOR, bypass.
            if subj_type in ["CORE", "ELECTIVE"] and enr_type in ["REGULAR", "ELECTIVE"]:
                # Department boundary check
                if student.department_id != session.department_id:
                    await FraudService.log_fraud(db, student_id, session.id, "ACADEMIC_AUTHORIZATION_FAILURE", "Department mismatch for CORE/ELECTIVE", data.device_uuid)
                    raise AcademicAuthorizationError(message="You are not authorized for this department's subject.")

        return session

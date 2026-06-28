from datetime import datetime, timedelta, timezone
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.logging import get_logger
from app.core.config import get_settings
from app.models.attendance_record import AttendanceRecord
from app.models.attendance_session import AttendanceSession
from app.schemas.attendance import AttendanceRecordOut, MarkAttendanceRequest
from app.core.exceptions import DuplicateAttendanceError, SessionNotFoundError, SessionExpiredError
from app.utils.attendance_token import generate_attendance_token

from .validation_service import ValidationService

logger = get_logger("apas.services.attendance")
settings = get_settings()

class AttendanceService:
    """Orchestrator for Attendance"""

    @staticmethod
    async def mark_attendance(
        db: AsyncSession,
        student_id: UUID,
        data: MarkAttendanceRequest,
    ) -> AttendanceRecordOut:
        
        # 1. Validation pipeline
        session = await ValidationService.validate_attendance(db, student_id, data)

        # 1.5 Explicit duplicate check
        existing_record = await db.scalar(
            select(AttendanceRecord).where(
                AttendanceRecord.session_id == session.id,
                AttendanceRecord.student_id == student_id,
            )
        )
        if existing_record:
            raise DuplicateAttendanceError()

        # 2. Persistence
        now_time = datetime.now(timezone.utc)
        started_at_aware = session.started_at
        if started_at_aware.tzinfo is None:
            started_at_aware = started_at_aware.replace(tzinfo=timezone.utc)
            
        is_late = now_time > (started_at_aware + timedelta(minutes=10))
        attendance_status = 'LATE' if is_late else 'ON_TIME'

        record = AttendanceRecord(
            session_id=session.id,
            student_id=student_id,
            attendance_method=data.attendance_method.upper(),
            device_uuid=data.device_uuid,
            token_used=data.attendance_token[:16] + "...",
            status=attendance_status,
        )

        try:
            db.add(record)
            await db.flush()
            await db.refresh(record)
        except IntegrityError:
            await db.rollback()
            raise DuplicateAttendanceError()

        logger.info(
            "Attendance marked",
            extra={
                "student_id": str(student_id),
                "session_id": str(session.id),
                "method": data.attendance_method.upper(),
            },
        )

        return AttendanceRecordOut.model_validate(record)

    @staticmethod
    async def get_session_token(
        db: AsyncSession,
        session_id: UUID,
        faculty_id: UUID,
    ) -> dict:
        result = await db.execute(
            select(AttendanceSession).where(
                AttendanceSession.id == session_id,
                AttendanceSession.faculty_id == faculty_id,
            )
        )
        session = result.scalar_one_or_none()
        if session is None:
            raise SessionNotFoundError()

        now = datetime.now(timezone.utc)
        if not session.is_active or now >= session.expires_at:
            raise SessionExpiredError()

        token = generate_attendance_token(session.id)
        session.current_token = token
        session.token_generated_at = now
        await db.flush()

        return {
            "session_id": str(session.id),
            "token": token,
            "generated_at": now.isoformat(),
            "expires_in_seconds": settings.TOKEN_ROTATION_INTERVAL,
        }

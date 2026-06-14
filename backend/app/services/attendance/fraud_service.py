from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.logging import get_logger
from app.models.fraud_log import FraudLog
from app.models.student import Student
from app.models.attendance_session import AttendanceSession

logger = get_logger("apas.services.attendance.fraud")

class FraudService:
    @staticmethod
    async def log_fraud(
        db: AsyncSession,
        student_id: UUID | None,
        session_id: UUID | None,
        fraud_type: str,
        description: str,
        device_uuid: str | None = None,
    ) -> None:
        fraud_log = FraudLog(
            student_id=student_id,
            session_id=session_id,
            fraud_type=fraud_type,
            description=description,
            device_uuid=device_uuid,
        )
        db.add(fraud_log)
        await db.flush()

        logger.warning(
            f"Fraud detected: {fraud_type}",
            extra={
                "student_id": str(student_id) if student_id else None,
                "session_id": str(session_id) if session_id else None,
                "fraud_type": fraud_type,
            },
        )
        
        if student_id:
            from app.services.governance_service import GovernanceService
            await GovernanceService.send_notification(
                db=db,
                user_id=student_id,
                title="Security Alert",
                message=f"Suspicious activity detected ({fraud_type}). Ensure you are using your registered device and within the classroom.",
                notification_type="ALERT"
            )

    @staticmethod
    async def get_session_fraud_logs(db: AsyncSession, session_id: UUID, faculty_id: UUID | None = None) -> list:
        from app.core.exceptions import SessionNotFoundError

        query = select(AttendanceSession).where(AttendanceSession.id == session_id)
        result = await db.execute(query)
        session = result.scalar_one_or_none()
        if session is None:
            raise SessionNotFoundError()
            
        if faculty_id and session.faculty_id != faculty_id:
            from app.core.exceptions import AcademicAuthorizationError
            raise AcademicAuthorizationError(message="You are not authorized to view this session's fraud logs")

        logs_result = await db.execute(
            select(FraudLog, Student.full_name, Student.prn, Student.roll_number)
            .outerjoin(Student, FraudLog.student_id == Student.id)
            .where(FraudLog.session_id == session_id)
            .order_by(FraudLog.logged_at.desc())
        )
        rows = logs_result.all()

        return [
            {
                "id": log.id,
                "student_id": log.student_id,
                "student_name": full_name,
                "prn": prn,
                "roll_number": roll_number,
                "fraud_type": log.fraud_type,
                "description": log.description,
                "logged_at": log.logged_at,
                "device_identifier": log.device_uuid,
                "classroom": session.classroom,
                "severity": (
                    "MEDIUM" if log.fraud_type in ["DEVICE_MISMATCH", "EXPIRED_TOKEN"]
                    else "LOW"
                ),
                "attempt_status": "BLOCKED"
            }
            for log, full_name, prn, roll_number in rows
        ]

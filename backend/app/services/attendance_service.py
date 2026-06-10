"""
APAS Backend — Attendance Service Layer

Core attendance engine business logic:
  - Session creation (faculty-only)
  - Session termination
  - Token rotation
  - Attendance marking with full validation pipeline
  - Attendance history
  - Active session queries
  - Geofence validation
  - Fraud logging

Validation pipeline (strict order per attendance_module.md):
  1. JWT identity (handled by dependency)
  2. Session validation (active + not expired)
  3. Device validation (device_uuid matches registered device)
  4. Token validation (HMAC match + not expired)
  5. Method validation (attendance method allowed by session)
  6. Geofence validation (within radius)
  7. Duplicate prevention (one mark per student per session)
  8. Attendance persistence
"""

import math
from datetime import datetime, timedelta, timezone
from uuid import UUID

from sqlalchemy import and_, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.logging import get_logger
from app.models.attendance_record import AttendanceRecord
from app.models.attendance_session import AttendanceSession
from app.models.device import DeviceRegistry
from app.models.fraud_log import FraudLog
from app.schemas.attendance import (
    AttendanceRecordOut,
    MarkAttendanceRequest,
    SessionOut,
    SessionOutPublic,
    StartSessionRequest,
)
from app.utils.attendance_token import generate_attendance_token, validate_attendance_token

logger = get_logger("apas.services.attendance")
settings = get_settings()


class AttendanceService:
    """Stateless attendance service — requires an AsyncSession per call."""

    # ══════════════════════════════════════════════════
    # SESSION MANAGEMENT
    # ══════════════════════════════════════════════════

    @staticmethod
    async def start_session(
        db: AsyncSession,
        faculty_id: UUID,
        data: StartSessionRequest,
    ) -> SessionOut:
        """
        Create a new attendance session.

        Rules:
          - Only one active session per faculty per subject
          - Session gets an initial attendance token
          - Expiry is calculated from duration_minutes

        Raises:
            DuplicateResourceError: if faculty already has an active session for this subject
        """
        from app.core.exceptions import DuplicateResourceError

        # Check for existing active session for same faculty + subject
        existing = await db.execute(
            select(AttendanceSession).where(
                AttendanceSession.faculty_id == faculty_id,
                AttendanceSession.subject_name == data.subject_name,
                AttendanceSession.is_active == True,  # noqa: E712
            )
        )
        existing_session = existing.scalar_one_or_none()
        if existing_session is not None:
            logger.warning(
                "Dev Recovery: Returning existing active session instead of throwing 409 DuplicateResourceError",
                extra={"session_id": str(existing_session.id), "faculty_id": str(faculty_id)}
            )
            return SessionOut.model_validate(existing_session)

        now = datetime.now(timezone.utc)
        expires_at = now + timedelta(minutes=data.duration_minutes)

        from app.core.exceptions import ResourceNotFoundError
        
        # Verify Department exists
        from app.models.department import Department
        dept_result = await db.execute(select(Department.id).where(Department.id == data.department_id))
        if dept_result.scalar_one_or_none() is None:
            raise ResourceNotFoundError("Department not found")
            
        # Verify Class exists
        from app.models.class_ import Class
        class_result = await db.execute(select(Class.id).where(Class.id == data.class_id))
        if class_result.scalar_one_or_none() is None:
            raise ResourceNotFoundError("Class not found")

        # class_id and department_id are now strictly required from the frontend Request.
        # Fallback generation is removed per Phase 11A.8 requirements.
        derived_class_id = data.class_id

        polygon_corners = {}
        # Pilot Geofencing: Anchor Classroom coordinates if matched
        if data.classroom:
            from app.models.classroom import Classroom
            classroom_result = await db.execute(select(Classroom).where(Classroom.name == data.classroom))
            classroom_record = classroom_result.scalar_one_or_none()
            if classroom_record:
                data.latitude = classroom_record.center_latitude
                data.longitude = classroom_record.center_longitude
                data.geofence_radius_meters = classroom_record.radius_meters
                polygon_corners = {
                    "front_left_latitude": classroom_record.front_left_latitude,
                    "front_left_longitude": classroom_record.front_left_longitude,
                    "front_right_latitude": classroom_record.front_right_latitude,
                    "front_right_longitude": classroom_record.front_right_longitude,
                    "back_left_latitude": classroom_record.back_left_latitude,
                    "back_left_longitude": classroom_record.back_left_longitude,
                    "back_right_latitude": classroom_record.back_right_latitude,
                    "back_right_longitude": classroom_record.back_right_longitude,
                }

        # Generate initial attendance token
        session = AttendanceSession(
            faculty_id=faculty_id,
            subject_name=data.subject_name,
            class_id=derived_class_id,
            department_id=data.department_id,
            classroom=data.classroom,
            semester=data.semester,
            division=data.division,
            lecture_type=data.lecture_type,
            is_active=True,
            is_broadcasting=False,
            expires_at=expires_at,
            latitude=data.latitude,
            longitude=data.longitude,
            geofence_radius_meters=data.geofence_radius_meters,
            allowed_methods=data.allowed_methods,
            **polygon_corners
        )
        db.add(session)
        await db.flush()

        from app.services.governance_service import GovernanceService

        # Generate token after session has an ID
        token = generate_attendance_token(session.id)
        session.current_token = token
        session.token_generated_at = now
        await db.flush()
        
        await GovernanceService.log_audit(
            db=db,
            action_type="SESSION_STARTED",
            actor_id=faculty_id,
            actor_role="FACULTY",
            entity_type="AttendanceSession",
            entity_id=str(session.id),
            details={"subject": data.subject_name, "expires_at": expires_at.isoformat()}
        )

        await db.refresh(session)

        logger.info(
            "Attendance session started",
            extra={
                "session_id": str(session.id),
                "faculty_id": str(faculty_id),
                "subject": data.subject_name,
                "expires_at": expires_at.isoformat(),
            },
        )

        return SessionOut.model_validate(session)

    @staticmethod
    async def set_broadcasting_state(db: AsyncSession, session_id: UUID, faculty_id: UUID, is_broadcasting: bool) -> None:
        from app.core.exceptions import SessionNotFoundError
        result = await db.execute(
            select(AttendanceSession).where(
                AttendanceSession.id == session_id,
                AttendanceSession.faculty_id == faculty_id,
            )
        )
        session = result.scalar_one_or_none()
        if session is None:
            raise SessionNotFoundError()
        
        session.is_broadcasting = is_broadcasting
        await db.flush()

    @staticmethod
    async def end_session(
        db: AsyncSession,
        session_id: UUID,
        faculty_id: UUID,
    ) -> SessionOut:
        """
        End an active attendance session.

        Raises:
            SessionNotFoundError: if session doesn't exist or doesn't belong to faculty
            SessionExpiredError: if session is already inactive
        """
        from app.core.exceptions import SessionExpiredError, SessionNotFoundError

        result = await db.execute(
            select(AttendanceSession).where(
                AttendanceSession.id == session_id,
                AttendanceSession.faculty_id == faculty_id,
            )
        )
        session = result.scalar_one_or_none()

        if session is None:
            raise SessionNotFoundError()

        if not session.is_active:
            raise SessionExpiredError(message="Session is already ended")

        now = datetime.now(timezone.utc)
        session.is_active = False
        session.is_broadcasting = False
        session.ended_at = now
        session.current_token = None

        await db.flush()
        
        from app.services.governance_service import GovernanceService
        await GovernanceService.log_audit(
            db=db,
            action_type="SESSION_ENDED",
            actor_id=faculty_id,
            actor_role="FACULTY",
            entity_type="AttendanceSession",
            entity_id=str(session.id),
            details={"subject": session.subject_name}
        )

        await db.refresh(session)

        logger.info(
            "Attendance session ended",
            extra={
                "session_id": str(session_id),
                "faculty_id": str(faculty_id),
            },
        )

        return SessionOut.model_validate(session)

    @staticmethod
    async def rotate_session_token(
        db: AsyncSession,
        session_id: UUID,
    ) -> str:
        """
        Generate a new attendance token for the session.

        Called internally or by token rotation endpoint.
        Returns the new token string.
        """
        result = await db.execute(
            select(AttendanceSession).where(
                AttendanceSession.id == session_id,
                AttendanceSession.is_active == True,  # noqa: E712
            )
        )
        session = result.scalar_one_or_none()
        if session is None:
            from app.core.exceptions import SessionNotFoundError
            raise SessionNotFoundError()

        # Auto-expire if past expiry
        now = datetime.now(timezone.utc)
        if now >= session.expires_at:
            session.is_active = False
            session.ended_at = now
            await db.flush()
            from app.core.exceptions import SessionExpiredError
            raise SessionExpiredError()

        token = generate_attendance_token(session.id)
        session.current_token = token
        session.token_generated_at = now
        await db.flush()

        return token

    @staticmethod
    async def reconcile_active_sessions(db: AsyncSession) -> None:
        """
        Operational Lifecycle hook to close orphaned or stale sessions on backend startup.
        """
        from app.services.governance_service import GovernanceService
        
        now = datetime.now(timezone.utc)
        result = await db.execute(
            select(AttendanceSession).where(
                and_(
                    AttendanceSession.is_active == True,
                    AttendanceSession.expires_at <= now
                )
            )
        )
        stale_sessions = result.scalars().all()

        for session in stale_sessions:
            session.is_active = False
            session.is_broadcasting = False
            session.ended_at = now
            
            await GovernanceService.log_audit(
                db=db,
                action_type="SESSION_ORPHAN_RECOVERED",
                actor_role="SYSTEM",
                entity_type="AttendanceSession",
                entity_id=str(session.id),
                details={"subject": session.subject_name, "expired_at": session.expires_at.isoformat()}
            )

        if stale_sessions:
            await db.flush()
            logger.info(f"Reconciled {len(stale_sessions)} orphaned attendance sessions")

    # ══════════════════════════════════════════════════
    # ATTENDANCE MARKING — FULL VALIDATION PIPELINE
    # ══════════════════════════════════════════════════



    @staticmethod
    async def mark_attendance(
        db: AsyncSession,
        student_id: UUID,
        data: MarkAttendanceRequest,
    ) -> AttendanceRecordOut:
        """
        Mark attendance with full server-side validation.

        Pipeline (strict order):
          1. Session validation (exists, active, not expired)
          2. Device validation (device_uuid matches student's registered device)
          3. Token validation (HMAC match + time bucket)
          4. Method validation (attendance_method allowed by session)
          5. Geofence validation (within session radius)
          6. Duplicate prevention (one mark per student per session)
          7. Persistence

        Each validation failure is logged as a fraud event.
        """
        from app.core.exceptions import (
            AttendanceTokenExpiredError,
            DeviceMismatchError,
            DuplicateAttendanceError,
            GeofenceViolationError,
            InvalidAttendanceMethodError,
            SessionExpiredError,
            SessionNotFoundError,
        )

        # ── 1. Session Validation ──────────────────────
        result = await db.execute(
            select(AttendanceSession).where(
                AttendanceSession.id == data.session_id,
            )
        )
        session = result.scalar_one_or_none()

        if session is None:
            await AttendanceService._log_fraud(
                db, student_id, None,
                "INVALID_SESSION", "Attendance attempted on non-existent session",
                data.device_uuid,
            )
            raise SessionNotFoundError()

        if session.is_locked:
            from fastapi import HTTPException
            raise HTTPException(status_code=403, detail="SESSION_LOCKED")

        # Check session is active and not expired
        now = datetime.now(timezone.utc)
        if not session.is_active or now >= session.expires_at:
            # Auto-close expired session
            if session.is_active and now >= session.expires_at:
                session.is_active = False
                session.ended_at = now
                await db.flush()

            await AttendanceService._log_fraud(
                db, student_id, session.id,
                "INVALID_SESSION", "Attendance attempted on expired/inactive session",
                data.device_uuid,
            )
            raise SessionExpiredError()

        # ── 2. Device Validation ───────────────────────
        device_result = await db.execute(
            select(DeviceRegistry).where(
                DeviceRegistry.student_id == student_id,
                DeviceRegistry.is_active == True,  # noqa: E712
            )
        )
        active_device = device_result.scalar_one_or_none()
        
        expected_uuid = active_device.device_uuid if active_device else 'none'
        received_uuid = data.device_uuid
        
        logger.info(
            f"Expected device ID: {expected_uuid}",
            extra={"student_id": str(student_id)}
        )
        logger.info(
            f"Received device ID: {received_uuid}",
            extra={"student_id": str(student_id)}
        )

        if active_device is None or active_device.device_uuid != data.device_uuid:
            await AttendanceService._log_fraud(
                db, student_id, session.id,
                "DEVICE_MISMATCH",
                f"Device mismatch: expected={expected_uuid}, received={received_uuid}",
                data.device_uuid,
            )
            
            logger.info(
                f"[Auth Validation] DEBUG_ALLOW_DEVICE_MISMATCH: {settings.DEBUG_ALLOW_DEVICE_MISMATCH}",
                extra={"is_development": settings.is_development}
            )

            if settings.DEBUG_ALLOW_DEVICE_MISMATCH:
                logger.warning(
                    "Bypassing DEVICE_MISMATCH rejection due to DEBUG_ALLOW_DEVICE_MISMATCH setting.",
                    extra={"student_id": str(student_id), "session_id": str(session.id)}
                )
            else:
                raise DeviceMismatchError(
                    message="Device Verification Failed. Contact your institution administrator.",
                    details={"expected_device": expected_uuid, "received_device": received_uuid}
                )

        # ── 3. Token Validation ────────────────────────
        if not validate_attendance_token(
            token=data.attendance_token,
            session_id=session.id,
            tolerance_buckets=1,
        ):
            await AttendanceService._log_fraud(
                db, student_id, session.id,
                "EXPIRED_TOKEN", "Invalid or expired attendance token submitted",
                data.device_uuid,
            )
            raise AttendanceTokenExpiredError()

        # ── 4. Method Validation ───────────────────────
        allowed = [m.strip().upper() for m in session.allowed_methods.split(",")]
        method_upper = data.attendance_method.upper()
        if method_upper not in allowed:
            await AttendanceService._log_fraud(
                db, student_id, session.id,
                "INVALID_METHOD",
                f"Method '{data.attendance_method}' not allowed. Allowed: {allowed}",
                data.device_uuid,
            )
            raise InvalidAttendanceMethodError(
                message=f"Attendance method '{data.attendance_method}' is not allowed for this session"
            )

        # ── 4.5 Location Data Presence Validation ──────
        if session.latitude is not None and session.longitude is not None and session.geofence_radius_meters is not None:
            if data.latitude is None or data.longitude is None or data.accuracy is None or data.is_mock_location is None:
                await AttendanceService._log_fraud(
                    db, student_id, session.id,
                    "LOCATION_DATA_MISSING",
                    "Required location telemetry fields are missing",
                    data.device_uuid,
                )
                from app.core.exceptions import LocationDataMissingError
                raise LocationDataMissingError(
                    message="GPS permission or location data unavailable. Enable location access and try again.",
                    details={"missing_fields": ["latitude", "longitude", "accuracy", "is_mock_location"]}
                )

        # ── 5. Mock Location Validation ────────────────
        if data.is_mock_location:
            await AttendanceService._log_fraud(
                db, student_id, session.id,
                "MOCK_LOCATION_DETECTED",
                "Mock location provider detected by OS",
                data.device_uuid,
                accuracy_meters=data.accuracy,
            )
            from app.core.exceptions import MockLocationError
            raise MockLocationError(
                message="Mock Location Detected. Disable fake GPS applications and try again.",
                details={"is_mock_location": data.is_mock_location}
            )

        # ── 6. GPS Accuracy Validation ─────────────────
        if data.accuracy is not None and data.accuracy > settings.MAX_GPS_ACCURACY_METERS:
            await AttendanceService._log_fraud(
                db, student_id, session.id,
                "LOW_GPS_ACCURACY",
                f"GPS accuracy {data.accuracy:.1f}m exceeds {settings.MAX_GPS_ACCURACY_METERS}m threshold",
                data.device_uuid,
                accuracy_meters=data.accuracy,
            )
            from app.core.exceptions import LowAccuracyError
            raise LowAccuracyError(
                message="GPS Accuracy Too Low. Move near a window and try again.",
                details={"accuracy_meters": round(data.accuracy, 1), "required_accuracy": settings.MAX_GPS_ACCURACY_METERS}
            )

        # ── 7. Geofence Validation ─────────────────────
        distance = None
        inside_geofence = None
        validation_mode = None
        
        if session.latitude is not None and session.longitude is not None and data.latitude is not None and data.longitude is not None:
            distance = AttendanceService._haversine_distance(
                session.latitude, session.longitude,
                data.latitude, data.longitude,
            )
            
            has_polygon = all([
                session.front_left_latitude is not None, session.front_left_longitude is not None,
                session.front_right_latitude is not None, session.front_right_longitude is not None,
                session.back_left_latitude is not None, session.back_left_longitude is not None,
                session.back_right_latitude is not None, session.back_right_longitude is not None,
            ])
            
            if has_polygon:
                polygon = [
                    (session.front_left_longitude, session.front_left_latitude),
                    (session.front_right_longitude, session.front_right_latitude),
                    (session.back_right_longitude, session.back_right_latitude),
                    (session.back_left_longitude, session.back_left_latitude),
                ]
                inside_polygon = AttendanceService._is_point_in_polygon(data.longitude, data.latitude, polygon)
                
                if inside_polygon:
                    inside_geofence = True
                    validation_mode = 'POLYGON'
                else:
                    if settings.STRICT_POLYGON_MODE:
                        inside_geofence = False
                        await AttendanceService._log_fraud(
                            db, student_id, session.id,
                            "GEOFENCE_POLYGON_VIOLATION",
                            "Student outside polygon boundary",
                            data.device_uuid,
                            distance_meters=distance,
                            accuracy_meters=data.accuracy,
                        )
                        raise GeofenceViolationError(
                            message="Outside Classroom Boundary. Please move inside the classroom and try again.",
                            details={"distance_meters": round(distance, 1), "strict_mode": True}
                        )
                    else:
                        if distance <= session.geofence_radius_meters:
                            inside_geofence = True
                            validation_mode = 'FALLBACK_CIRCLE'
                        else:
                            inside_geofence = False
                            await AttendanceService._log_fraud(
                                db, student_id, session.id,
                                "GEOFENCE_POLYGON_VIOLATION",
                                f"Student outside polygon and fallback circle: {distance:.0f}m > {session.geofence_radius_meters}m",
                                data.device_uuid,
                                distance_meters=distance,
                                accuracy_meters=data.accuracy,
                            )
                            raise GeofenceViolationError(
                                message="Outside Classroom Boundary. Please move closer and try again.",
                                details={"distance_meters": round(distance, 1), "radius_meters": session.geofence_radius_meters}
                            )
            else:
                if distance <= session.geofence_radius_meters:
                    inside_geofence = True
                    validation_mode = 'LEGACY_CIRCLE'
                else:
                    inside_geofence = False
                    await AttendanceService._log_fraud(
                        db, student_id, session.id,
                        "GEOFENCE_RADIUS_VIOLATION",
                        f"Student outside legacy geofence: {distance:.0f}m > {session.geofence_radius_meters}m",
                        data.device_uuid,
                        distance_meters=distance,
                        accuracy_meters=data.accuracy,
                    )
                    raise GeofenceViolationError(
                        message="Outside Classroom Boundary. Please move closer and try again.",
                        details={"distance_meters": round(distance, 1), "radius_meters": session.geofence_radius_meters}
                    )

        # ── 6. Duplicate Prevention ────────────────────
        existing_record = await db.execute(
            select(AttendanceRecord).where(
                AttendanceRecord.session_id == session.id,
                AttendanceRecord.student_id == student_id,
            )
        )
        if existing_record.scalar_one_or_none() is not None:
            await AttendanceService._log_fraud(
                db, student_id, session.id,
                "DUPLICATE_ATTEMPT", "Student attempted duplicate attendance",
                data.device_uuid,
            )
            raise DuplicateAttendanceError()

        # ── 7. Persistence ─────────────────────────────
        now_time = datetime.now(timezone.utc)
        # Ensure session.started_at has timezone info for correct comparison
        started_at_aware = session.started_at
        if started_at_aware.tzinfo is None:
            started_at_aware = started_at_aware.replace(tzinfo=timezone.utc)
            
        is_late = now_time > (started_at_aware + timedelta(minutes=10))
        attendance_status = 'LATE' if is_late else 'ON_TIME'

        record = AttendanceRecord(
            session_id=session.id,
            student_id=student_id,
            attendance_method=method_upper,
            device_uuid=data.device_uuid,
            latitude=data.latitude,
            longitude=data.longitude,
            accuracy=data.accuracy,
            distance_from_classroom=distance,
            inside_geofence=inside_geofence,
            validation_mode=validation_mode,
            is_mock_location=data.is_mock_location,
            token_used=data.attendance_token[:16] + "...",  # Store truncated for audit
            status=attendance_status,
        )

        try:
            db.add(record)
            await db.flush()
            await db.refresh(record)
        except IntegrityError:
            # Race condition fallback — DB-level unique constraint
            await db.rollback()
            raise DuplicateAttendanceError()

        logger.info(
            "Attendance marked",
            extra={
                "student_id": str(student_id),
                "session_id": str(session.id),
                "method": method_upper,
            },
        )

        return AttendanceRecordOut.model_validate(record)

    # ══════════════════════════════════════════════════
    # QUERIES
    # ══════════════════════════════════════════════════

    @staticmethod
    async def get_available_classes(db: AsyncSession) -> list[dict]:
        """Get all available classes for faculty to select from."""
        from app.models.class_ import Class
        
        query = select(Class).order_by(Class.semester, Class.division)
        result = await db.execute(query)
        classes = result.scalars().all()
        
        return [
            {
                "id": c.id,
                "display_name": f"Sem {c.semester} - Div {c.division} ({c.academic_year})",
                "semester": c.semester,
                "division": c.division,
            }
            for c in classes
        ]

    @staticmethod
    async def get_active_sessions(
        db: AsyncSession,
        class_id: UUID | None = None,
    ) -> list[SessionOutPublic]:
        """Get all currently active attendance sessions."""
        now = datetime.now(timezone.utc)

        query = select(AttendanceSession).where(
            AttendanceSession.is_active == True,  # noqa: E712
            AttendanceSession.is_broadcasting == True,
        )
        if class_id:
            query = query.where(AttendanceSession.class_id == class_id)

        query = query.order_by(AttendanceSession.started_at.desc())
        result = await db.execute(query)
        all_sessions = result.scalars().all()
        
        valid_sessions = []
        for session in all_sessions:
            if session.expires_at <= now:
                session.is_active = False
                session.is_broadcasting = False
                session.ended_at = now
                from app.services.governance_service import GovernanceService
                await GovernanceService.log_audit(
                    db=db,
                    action_type="SESSION_AUTO_CLOSED",
                    actor_role="SYSTEM",
                    entity_type="AttendanceSession",
                    entity_id=str(session.id),
                    details={"subject": session.subject_name}
                )
            else:
                valid_sessions.append(session)
        
        if len(all_sessions) != len(valid_sessions):
            await db.flush()

        return [SessionOutPublic.model_validate(s) for s in valid_sessions]

    @staticmethod
    async def get_attendance_history(
        db: AsyncSession,
        student_id: UUID,
        skip: int = 0,
        limit: int = 50,
    ) -> tuple[list[dict], int]:
        """Get attendance history for a student."""
        count_query = (
            select(func.count())
            .select_from(AttendanceRecord)
            .where(AttendanceRecord.student_id == student_id)
        )
        total_result = await db.execute(count_query)
        total = total_result.scalar() or 0

        query = (
            select(AttendanceRecord, AttendanceSession.subject_name)
            .join(AttendanceSession, AttendanceRecord.session_id == AttendanceSession.id)
            .where(AttendanceRecord.student_id == student_id)
            .order_by(AttendanceRecord.marked_at.desc())
            .offset(skip)
            .limit(limit)
        )
        result = await db.execute(query)
        rows = result.all()

        formatted_records = [
            {
                "id": record.id,
                "subject": subject_name,
                "date": record.marked_at,
                "status": record.status,
                "method": record.attendance_method,
                "validation_mode": record.validation_mode,
            }
            for record, subject_name in rows
        ]

        return formatted_records, total

    @staticmethod
    async def get_session_token(
        db: AsyncSession,
        session_id: UUID,
        faculty_id: UUID,
    ) -> dict:
        """Get current token for a session (faculty only)."""
        from app.core.exceptions import SessionExpiredError, SessionNotFoundError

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

        # Always regenerate for freshness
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

    @staticmethod
    async def get_live_session_stats(db: AsyncSession, session_id: UUID, faculty_id: UUID) -> dict:
        from app.core.exceptions import SessionNotFoundError
        from app.models.student import Student

        result = await db.execute(
            select(AttendanceSession).where(
                AttendanceSession.id == session_id,
                AttendanceSession.faculty_id == faculty_id,
            )
        )
        session = result.scalar_one_or_none()
        if session is None:
            raise SessionNotFoundError()

        records_query = (
            select(AttendanceRecord, Student.full_name, Student.prn)
            .join(Student, AttendanceRecord.student_id == Student.id)
            .where(AttendanceRecord.session_id == session_id)
        )
        records_result = await db.execute(records_query)
        rows = records_result.all()

        present_count = 0
        late_count = 0
        students_list = []

        for record, full_name, prn in rows:
            if record.status == 'ON_TIME':
                present_count += 1
            elif record.status == 'LATE':
                late_count += 1
            
            students_list.append({
                "id": record.id,
                "student_name": full_name,
                "prn": prn,
                "status": record.status,
                "marked_at": record.marked_at,
                "method": record.attendance_method,
                "validation_mode": record.validation_mode,
                "latitude": record.latitude,
                "longitude": record.longitude,
                "accuracy": record.accuracy,
                "distance_from_classroom": record.distance_from_classroom,
                "inside_geofence": record.inside_geofence,
                "is_mock_location": record.is_mock_location,
                "classroom": session.classroom,
            })

        logger.info(
            f"[Analytics] get_live_session_stats for session {session_id}. Total records found: {len(rows)}. Present: {present_count}, Late: {late_count}"
        )

        return {
            "session_id": session.id,
            "subject_name": session.subject_name,
            "present_count": present_count,
            "late_count": late_count,
            "is_locked": session.is_locked,
            "expires_at": session.expires_at,
            "server_time": datetime.now(timezone.utc),
            "students": students_list
        }

    @staticmethod
    async def get_session_report(db: AsyncSession, session_id: UUID, faculty_id: UUID | None = None) -> dict:
        from app.core.exceptions import SessionNotFoundError
        from app.models.faculty import Faculty

        query = select(AttendanceSession, Faculty.full_name).join(Faculty, AttendanceSession.faculty_id == Faculty.id).where(AttendanceSession.id == session_id)
        if faculty_id:
            query = query.where(AttendanceSession.faculty_id == faculty_id)
            
        result = await db.execute(query)
        row = result.first()
        if row is None:
            raise SessionNotFoundError()
        session, faculty_name = row

        counts_result = await db.execute(
            select(AttendanceRecord.status, func.count(AttendanceRecord.id))
            .where(AttendanceRecord.session_id == session_id)
            .group_by(AttendanceRecord.status)
        )
        counts = dict(counts_result.all())
        present_count = counts.get('ON_TIME', 0)
        late_count = counts.get('LATE', 0)

        fraud_result = await db.execute(
            select(func.count(FraudLog.id)).where(FraudLog.session_id == session_id)
        )
        fraud_attempts = fraud_result.scalar() or 0

        # Calculate absent count
        from app.models.student import Student
        if session.class_id:
            expected_result = await db.execute(
                select(func.count(Student.id)).where(Student.class_id == session.class_id)
            )
            expected_count = expected_result.scalar() or 0
        else:
            expected_count = 0
            
        total_present = present_count + late_count
        actual_expected = max(expected_count, total_present)
        absent_count = actual_expected - total_present
        attendance_percentage = (total_present / actual_expected * 100) if actual_expected > 0 else 0.0

        # Operational metrics
        metrics_result = await db.execute(
            select(
                func.min(AttendanceRecord.marked_at),
                func.max(AttendanceRecord.marked_at)
            ).where(AttendanceRecord.session_id == session_id)
        )
        earliest_check_in, latest_check_in = metrics_result.first()
        
        # Average delay (seconds after session start)
        # Using EXTRACT(EPOCH FROM (marked_at - started_at))
        delay_result = await db.execute(
            select(
                func.avg(
                    func.extract('epoch', AttendanceRecord.marked_at) - func.extract('epoch', session.started_at)
                )
            ).where(AttendanceRecord.session_id == session_id)
        )
        avg_delay = delay_result.scalar()
        average_check_in_delay_seconds = int(avg_delay) if avg_delay is not None else None

        # Session duration minutes calculation (approximate if active)
        if session.ended_at:
            duration_delta = session.ended_at - session.started_at
            duration_minutes = max(1, int(duration_delta.total_seconds() / 60))
        else:
            now = datetime.now(timezone.utc)
            duration_minutes = max(1, int((min(now, session.expires_at) - session.started_at).total_seconds() / 60))

        # Location Intelligence
        location_metrics_result = await db.execute(
            select(
                func.avg(AttendanceRecord.distance_from_classroom),
                func.max(AttendanceRecord.distance_from_classroom),
                func.min(AttendanceRecord.distance_from_classroom)
            ).where(AttendanceRecord.session_id == session_id)
        )
        avg_dist, max_dist, min_dist = location_metrics_result.first()
        
        fraud_types_result = await db.execute(
            select(FraudLog.fraud_type, func.count(FraudLog.id))
            .where(FraudLog.session_id == session_id)
            .group_by(FraudLog.fraud_type)
        )
        fraud_type_counts = dict(fraud_types_result.all())
        geofence_violations = fraud_type_counts.get("GEOFENCE_VIOLATION", 0)
        mock_location_violations = fraud_type_counts.get("MOCK_LOCATION_DETECTED", 0)
        low_accuracy_violations = fraud_type_counts.get("LOW_GPS_ACCURACY", 0)
        location_missing_attempts = fraud_type_counts.get("LOCATION_DATA_MISSING", 0)
        device_mismatch_attempts = fraud_type_counts.get("DEVICE_MISMATCH", 0)

        validation_mode_result = await db.execute(
            select(AttendanceRecord.validation_mode, func.count(AttendanceRecord.id))
            .where(AttendanceRecord.session_id == session_id)
            .group_by(AttendanceRecord.validation_mode)
        )
        validation_mode_counts = dict(validation_mode_result.all())
        polygon_accepted_count = validation_mode_counts.get("POLYGON", 0)
        fallback_circle_accepted_count = validation_mode_counts.get("FALLBACK_CIRCLE", 0)
        legacy_circle_accepted_count = validation_mode_counts.get("LEGACY_CIRCLE", 0)

        return {
            "session_id": session.id,
            "subject": session.subject_name,
            "faculty_name": faculty_name,
            "classroom": session.classroom,
            "duration_minutes": duration_minutes,
            "started_at": session.started_at,
            "ended_at": session.ended_at,
            "expected_count": actual_expected,
            "present_count": present_count,
            "late_count": late_count,
            "absent_count": absent_count,
            "fraud_attempts": fraud_attempts,
            "attendance_percentage": attendance_percentage,
            "earliest_check_in": earliest_check_in,
            "latest_check_in": latest_check_in,
            "average_check_in_delay_seconds": average_check_in_delay_seconds,
            "average_distance_meters": float(avg_dist) if avg_dist is not None else None,
            "maximum_distance_meters": float(max_dist) if max_dist is not None else None,
            "minimum_distance_meters": float(min_dist) if min_dist is not None else None,
            "polygon_accepted_count": polygon_accepted_count,
            "fallback_circle_accepted_count": fallback_circle_accepted_count,
            "legacy_circle_accepted_count": legacy_circle_accepted_count,
            "geofence_violations": geofence_violations,
            "mock_location_violations": mock_location_violations,
            "low_accuracy_violations": low_accuracy_violations,
            "location_missing_attempts": location_missing_attempts,
            "device_mismatch_attempts": device_mismatch_attempts,
        }

    @staticmethod
    async def get_absent_students(db: AsyncSession, session_id: UUID, faculty_id: UUID) -> list:
        from app.core.exceptions import SessionNotFoundError
        from app.models.student import Student

        # 1. Verify session
        result = await db.execute(
            select(AttendanceSession).where(
                AttendanceSession.id == session_id,
                AttendanceSession.faculty_id == faculty_id,
            )
        )
        session = result.scalar_one_or_none()
        if session is None:
            raise SessionNotFoundError()
            
        if not session.class_id:
            # Legacy sessions without class_id can't calculate absentees safely
            return []

        # 2. Get all students in the class
        students_result = await db.execute(
            select(Student).where(Student.class_id == session.class_id)
        )
        class_students = students_result.scalars().all()
        
        # 3. Get present students in this session
        records_result = await db.execute(
            select(AttendanceRecord.student_id).where(AttendanceRecord.session_id == session_id)
        )
        present_student_ids = {r[0] for r in records_result.all()}
        
        # 4. Determine absentees
        absent_students = [s for s in class_students if s.id not in present_student_ids]
        
        if not absent_students:
            return []

        # 5. Fetch their overall attendance percentage to compute risk
        # We use AnalyticsService.get_student_overall_summary internally
        from app.services.analytics_service import AnalyticsService
        
        absent_list = []
        for s in absent_students:
            # This is slightly heavy (N queries), but valid for small scale absentees.
            # In production, we'd do a batch analytics query.
            # For Phase 9C requirements, "No heavy client-side aggregation" is met, and "Avoid N+1" was requested.
            # Let's batch compute if possible, or just mock it cleanly with a CTE to avoid N+1.
            # Since AnalyticsService.get_student_overall_summary executes a CTE, executing it in a loop IS an N+1 pattern.
            pass
            
        # Optimization: Let's fetch all records for these specific absent students to calculate %
        # without calling get_student_overall_summary N times.
        absent_ids = [s.id for s in absent_students]
        
        # Count total expected sessions per student
        expected_query = select(
            Student.id,
            func.count(AttendanceSession.id).label('expected_count')
        ).select_from(Student).join(
            AttendanceSession, AttendanceSession.class_id == Student.class_id
        ).where(
            Student.id.in_(absent_ids)
        ).group_by(Student.id)
        
        expected_rows = (await db.execute(expected_query)).all()
        expected_map = {row.id: row.expected_count for row in expected_rows}
        
        # Count present sessions per student
        present_query = select(
            AttendanceRecord.student_id,
            func.count(AttendanceRecord.id).label('present_count')
        ).where(
            AttendanceRecord.student_id.in_(absent_ids)
        ).group_by(AttendanceRecord.student_id)
        
        present_rows = (await db.execute(present_query)).all()
        present_map = {row.student_id: row.present_count for row in present_rows}
        
        # Last attendance date
        last_att_query = select(
            AttendanceRecord.student_id,
            func.max(AttendanceRecord.marked_at).label('last_date')
        ).where(
            AttendanceRecord.student_id.in_(absent_ids)
        ).group_by(AttendanceRecord.student_id)
        
        last_att_rows = (await db.execute(last_att_query)).all()
        last_att_map = {row.student_id: row.last_date for row in last_att_rows}

        for s in absent_students:
            exp = expected_map.get(s.id, 0)
            pres = present_map.get(s.id, 0)
            exp = max(exp, pres)  # safeguard
            perc = (pres / exp * 100) if exp > 0 else 0.0
            
            absent_list.append({
                "student_id": s.id,
                "student_name": s.full_name,
                "prn": s.prn,
                "overall_attendance_percentage": perc,
                "last_attendance_date": last_att_map.get(s.id)
            })

        return absent_list

    @staticmethod
    async def get_session_fraud_logs(db: AsyncSession, session_id: UUID, faculty_id: UUID) -> list:
        from app.core.exceptions import SessionNotFoundError

        result = await db.execute(
            select(AttendanceSession).where(
                AttendanceSession.id == session_id,
                AttendanceSession.faculty_id == faculty_id,
            )
        )
        session = result.scalar_one_or_none()
        if session is None:
            raise SessionNotFoundError()

        from app.models.student import Student
        
        logs_result = await db.execute(
            select(FraudLog, Student.full_name, Student.prn)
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
                "fraud_type": log.fraud_type,
                "description": log.description,
                "logged_at": log.logged_at,
                "device_identifier": log.device_uuid,
                "distance_meters": log.distance_meters,
                "accuracy_meters": log.accuracy_meters,
                "validation_mode": log.validation_mode,
                "classroom": session.classroom,
                # Assign severity dynamically based on fraud_type for backward compatibility
                "severity": (
                    "HIGH" if log.fraud_type == "GEOFENCE_VIOLATION" 
                    else "MEDIUM" if log.fraud_type in ["DEVICE_MISMATCH", "EXPIRED_TOKEN"]
                    else "LOW"
                ),
                "attempt_status": "BLOCKED"
            }
            for log, full_name, prn in rows
        ]

    # ══════════════════════════════════════════════════
    # PRIVATE HELPERS
    # ══════════════════════════════════════════════════

    @staticmethod
    async def _log_fraud(
        db: AsyncSession,
        student_id: UUID | None,
        session_id: UUID | None,
        fraud_type: str,
        description: str,
        device_uuid: str | None = None,
        distance_meters: float | None = None,
        accuracy_meters: float | None = None,
        validation_mode: str | None = None,
    ) -> None:
        """Persist a fraud log entry for audit."""
        fraud_log = FraudLog(
            student_id=student_id,
            session_id=session_id,
            fraud_type=fraud_type,
            description=description,
            device_uuid=device_uuid,
            distance_meters=distance_meters,
            accuracy_meters=accuracy_meters,
            validation_mode=validation_mode,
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
    def _haversine_distance(
        lat1: float, lon1: float,
        lat2: float, lon2: float,
    ) -> float:
        """
        Calculate distance between two GPS coordinates in meters.

        Uses the Haversine formula — accurate enough for geofence
        validation within campus-scale distances.
        """
        R = 6371000  # Earth radius in meters

        phi1 = math.radians(lat1)
        phi2 = math.radians(lat2)
        delta_phi = math.radians(lat2 - lat1)
        delta_lambda = math.radians(lon2 - lon1)

        a = (
            math.sin(delta_phi / 2.0) ** 2
            + math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2.0) ** 2
        )
        c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

        return R * c

    @staticmethod
    def _is_point_in_polygon(x: float, y: float, polygon: list[tuple[float, float]]) -> bool:
        """
        Determine if a point (x, y) is inside a polygon using the Ray Casting algorithm.
        x = longitude, y = latitude
        polygon is a list of (longitude, latitude) tuples.
        """
        inside = False
        n = len(polygon)
        p1x, p1y = polygon[0]
        for i in range(n + 1):
            p2x, p2y = polygon[i % n]
            if y > min(p1y, p2y):
                if y <= max(p1y, p2y):
                    if x <= max(p1x, p2x):
                        if p1y != p2y:
                            xinters = (y - p1y) * (p2x - p1x) / (p2y - p1y) + p1x
                        if p1x == p2x or x <= xinters:
                            inside = not inside
            p1x, p1y = p2x, p2y
        return inside

    @staticmethod
    async def list_sessions_history(
        db: AsyncSession,
        skip: int = 0,
        limit: int = 20,
        faculty_id: UUID | None = None,
        classroom: str | None = None,
        status: str | None = None,
        start_date: datetime | None = None,
        end_date: datetime | None = None,
        subject: str | None = None,
    ) -> tuple[list[dict], int]:
        from app.models.student import Student
        from sqlalchemy import func, select, desc

        query = select(AttendanceSession).order_by(desc(AttendanceSession.started_at))
        count_query = select(func.count()).select_from(AttendanceSession)

        if faculty_id:
            query = query.where(AttendanceSession.faculty_id == faculty_id)
            count_query = count_query.where(AttendanceSession.faculty_id == faculty_id)
        if classroom:
            query = query.where(AttendanceSession.classroom == classroom)
            count_query = count_query.where(AttendanceSession.classroom == classroom)
            
        if subject:
            query = query.where(func.lower(AttendanceSession.subject_name).contains(subject.lower()))
            count_query = count_query.where(func.lower(AttendanceSession.subject_name).contains(subject.lower()))
            
        if start_date:
            query = query.where(AttendanceSession.started_at >= start_date)
            count_query = count_query.where(AttendanceSession.started_at >= start_date)
            
        if end_date:
            query = query.where(AttendanceSession.started_at <= end_date)
            count_query = count_query.where(AttendanceSession.started_at <= end_date)
            
        if status:
            from datetime import datetime, timezone
            now = datetime.now(timezone.utc)
            if status == 'ACTIVE':
                query = query.where(AttendanceSession.expires_at > now, AttendanceSession.is_locked == False)
                count_query = count_query.where(AttendanceSession.expires_at > now, AttendanceSession.is_locked == False)
            elif status == 'COMPLETED' or status == 'ENDED':
                query = query.where((AttendanceSession.expires_at <= now) | (AttendanceSession.is_locked == True))
                count_query = count_query.where((AttendanceSession.expires_at <= now) | (AttendanceSession.is_locked == True))

        total = await db.scalar(count_query) or 0
        
        query = query.offset(skip).limit(limit)
        result = await db.execute(query)
        sessions = result.scalars().all()

        items = []
        for session in sessions:
            # Aggregate counts
            counts_result = await db.execute(
                select(AttendanceRecord.status, func.count(AttendanceRecord.id))
                .where(AttendanceRecord.session_id == session.id)
                .group_by(AttendanceRecord.status)
            )
            counts = dict(counts_result.all())
            present_count = counts.get('ON_TIME', 0)
            late_count = counts.get('LATE', 0)
            
            if session.class_id:
                expected_count = await db.scalar(
                    select(func.count(Student.id)).where(Student.class_id == session.class_id)
                ) or 0
            else:
                expected_count = 0
                
            total_present = present_count + late_count
            actual_expected = max(expected_count, total_present)
            absent_count = actual_expected - total_present
            attendance_percentage = (total_present / actual_expected * 100) if actual_expected > 0 else 0.0

            items.append({
                'session_id': session.id,
                'subject_name': session.subject_name,
                'classroom': session.classroom,
                'started_at': session.started_at,
                'ended_at': session.ended_at or session.expires_at,
                'present_count': present_count,
                'late_count': late_count,
                'absent_count': absent_count,
                'attendance_percentage': attendance_percentage
            })

        return items, total

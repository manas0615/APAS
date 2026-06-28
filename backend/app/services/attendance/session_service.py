from datetime import datetime, timedelta, timezone
from uuid import UUID

from sqlalchemy import select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.logging import get_logger
from app.models.attendance_session import AttendanceSession
from app.schemas.attendance import SessionOut, SessionOutPublic, StartSessionRequest
from app.utils.attendance_token import generate_attendance_token
from app.core.exceptions import ResourceNotFoundError, SessionNotFoundError, SessionExpiredError

logger = get_logger("apas.services.attendance.session")

class SessionService:
    @staticmethod
    async def start_session(
        db: AsyncSession,
        faculty_id: UUID,
        data: StartSessionRequest,
    ) -> SessionOut:
        # Determine Subject ID vs Subject Name
        target_subject_id = data.subject_id
        target_subject_name = data.subject_name

        from app.models.subject import Subject
        from app.models.faculty_subject import FacultySubject
        from app.models.faculty import Faculty
        from app.models.department import Department
        from app.models.class_ import Class

        # If subject_id is not provided, try to find a subject by name (fallback for old APK)
        if not target_subject_id and target_subject_name:
            sub = await db.execute(select(Subject).where(Subject.subject_name.ilike(target_subject_name)))
            first_sub = sub.scalars().first()
            if first_sub:
                target_subject_id = first_sub.id
                target_subject_name = first_sub.subject_name
        elif target_subject_id:
            sub = await db.execute(select(Subject).where(Subject.id == target_subject_id))
            first_sub = sub.scalar_one_or_none()
            if not first_sub:
                raise ResourceNotFoundError("Subject not found")
            target_subject_name = first_sub.subject_name

        if not target_subject_name:
            raise ValueError("Either subject_id or subject_name must be provided")

        existing = await db.execute(
            select(AttendanceSession).where(
                AttendanceSession.faculty_id == faculty_id,
                AttendanceSession.subject_name == target_subject_name,
                AttendanceSession.is_active == True,
            )
        )
        existing_session = existing.scalar_one_or_none()
        if existing_session is not None:
            logger.warning(
                "Dev Recovery: Returning existing active session instead of throwing 409",
                extra={"session_id": str(existing_session.id), "faculty_id": str(faculty_id)}
            )
            return SessionOut.model_validate(existing_session)

        now = datetime.now(timezone.utc)
        expires_at = now + timedelta(minutes=data.duration_minutes)

        dept_result = await db.execute(select(Department.id).where(Department.id == data.department_id))
        if dept_result.scalar_one_or_none() is None:
            raise ResourceNotFoundError("Department not found")
            
        class_result = await db.execute(select(Class).where(Class.id == data.class_id))
        class_row = class_result.scalar_one_or_none()
        if class_row is None:
            raise ResourceNotFoundError("Class not found")

        # ── 3-WAY AUTHORIZATION ENFORCEMENT ──
        if target_subject_id:
            from app.core.exceptions import AcademicAuthorizationError
            
            faculty_result = await db.execute(select(Faculty).where(Faculty.id == faculty_id))
            faculty = faculty_result.scalar_one_or_none()
            
            subject_result = await db.execute(select(Subject).where(Subject.id == target_subject_id))
            subject = subject_result.scalar_one_or_none()
            
            # A. faculty.department_id == subject.department_id
            if faculty.department_id != subject.department_id:
                raise AcademicAuthorizationError("Faculty department does not match Subject department.")
            
            # B. class.department_id == subject.department_id
            if class_row.department_id != subject.department_id:
                raise AcademicAuthorizationError("Class department does not match Subject department.")
                
            # C. faculty_subject assignment exists
            fs_result = await db.execute(
                select(FacultySubject).where(
                    FacultySubject.faculty_id == faculty_id,
                    FacultySubject.subject_id == target_subject_id
                )
            )
            if fs_result.scalar_one_or_none() is None:
                raise AcademicAuthorizationError("You are not assigned to teach this subject.")

        session = AttendanceSession(
            faculty_id=faculty_id,
            subject_id=target_subject_id,
            subject_name=target_subject_name,
            class_id=class_row.id,
            department_id=data.department_id,
            classroom=data.classroom,
            semester=class_row.semester,
            division=class_row.division if class_row.division != "None" else None,
            lecture_type=data.lecture_type,
            is_active=True,
            is_broadcasting=False,
            expires_at=expires_at,
            allowed_methods=data.allowed_methods,
        )
        db.add(session)
        await db.flush()

        from app.services.governance_service import GovernanceService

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
        return SessionOut.model_validate(session)

    @staticmethod
    async def set_broadcasting_state(db: AsyncSession, session_id: UUID, faculty_id: UUID, is_broadcasting: bool) -> None:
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
        return SessionOut.model_validate(session)

    @staticmethod
    async def rotate_session_token(
        db: AsyncSession,
        session_id: UUID,
    ) -> str:
        result = await db.execute(
            select(AttendanceSession).where(
                AttendanceSession.id == session_id,
                AttendanceSession.is_active == True,
            )
        )
        session = result.scalar_one_or_none()
        if session is None:
            raise SessionNotFoundError()

        now = datetime.now(timezone.utc)
        if now >= session.expires_at:
            session.is_active = False
            session.ended_at = now
            await db.flush()
            raise SessionExpiredError()

        token = generate_attendance_token(session.id)
        session.current_token = token
        session.token_generated_at = now
        await db.flush()

        return token

    @staticmethod
    async def reconcile_active_sessions(db: AsyncSession) -> None:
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

    @staticmethod
    async def get_available_classes(db: AsyncSession) -> list[dict]:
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
        enrolled_subject_ids: list[UUID] | None = None,
    ) -> list[SessionOutPublic]:
        now = datetime.now(timezone.utc)

        query = select(AttendanceSession).where(
            AttendanceSession.is_active == True,
            AttendanceSession.is_broadcasting == True,
        )
        
        if class_id and enrolled_subject_ids:
            # Match either the student's primary class OR subjects they are explicitly enrolled in
            from sqlalchemy import or_
            query = query.where(
                or_(
                    AttendanceSession.class_id == class_id,
                    AttendanceSession.subject_id.in_(enrolled_subject_ids)
                )
            )
        elif class_id:
            query = query.where(AttendanceSession.class_id == class_id)
        elif enrolled_subject_ids:
            query = query.where(AttendanceSession.subject_id.in_(enrolled_subject_ids))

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

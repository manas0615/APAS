from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import select, func, desc
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.logging import get_logger
from app.models.attendance_record import AttendanceRecord
from app.models.attendance_session import AttendanceSession
from app.models.student import Student
from app.models.faculty import Faculty
from app.models.fraud_log import FraudLog

logger = get_logger("apas.services.attendance.reporting")

class ReportingService:
    @staticmethod
    async def get_attendance_history(
        db: AsyncSession,
        student_id: UUID,
        skip: int = 0,
        limit: int = 50,
        faculty_id: UUID | None = None,
    ) -> tuple[list[dict], int]:
        count_query = (
            select(func.count())
            .select_from(AttendanceRecord)
            .where(AttendanceRecord.student_id == student_id)
        )
        if faculty_id:
            count_query = count_query.join(AttendanceSession, AttendanceRecord.session_id == AttendanceSession.id).where(AttendanceSession.faculty_id == faculty_id)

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
        if faculty_id:
            query = query.where(AttendanceSession.faculty_id == faculty_id)

        result = await db.execute(query)
        rows = result.all()

        formatted_records = [
            {
                "id": record.id,
                "subject": subject_name,
                "date": record.marked_at,
                "status": record.status,
                "method": record.attendance_method,
            }
            for record, subject_name in rows
        ]

        return formatted_records, total

    @staticmethod
    async def get_live_session_stats(db: AsyncSession, session_id: UUID, faculty_id: UUID | None = None) -> dict:
        from app.core.exceptions import SessionNotFoundError

        query = select(AttendanceSession).where(AttendanceSession.id == session_id)
        result = await db.execute(query)
        session = result.scalar_one_or_none()
        if session is None:
            raise SessionNotFoundError()
            
        if faculty_id and session.faculty_id != faculty_id:
            from app.core.exceptions import AcademicAuthorizationError
            raise AcademicAuthorizationError(message="You are not authorized to view this session's live stats")

        records_query = (
            select(AttendanceRecord, Student.full_name, Student.prn, Student.roll_number)
            .join(Student, AttendanceRecord.student_id == Student.id)
            .where(AttendanceRecord.session_id == session_id)
        )
        records_result = await db.execute(records_query)
        rows = records_result.all()

        present_count = 0
        late_count = 0
        students_list = []

        for record, full_name, prn, roll_number in rows:
            if record.status == 'ON_TIME':
                present_count += 1
            elif record.status == 'LATE':
                late_count += 1
            
            students_list.append({
                "id": record.id,
                "student_name": full_name,
                "prn": prn,
                "roll_number": roll_number,
                "status": record.status,
                "marked_at": record.marked_at,
                "method": record.attendance_method,
                "classroom": session.classroom,
            })

        return {
            "session_id": session.id,
            "subject_name": session.subject_name,
            "department_name": session.department_name,
            "academic_year": session.academic_year,
            "semester": session.semester,
            "division": session.division,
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

        query = select(AttendanceSession, Faculty.full_name).join(Faculty, AttendanceSession.faculty_id == Faculty.id).where(AttendanceSession.id == session_id)
        result = await db.execute(query)
        row = result.first()
        if row is None:
            raise SessionNotFoundError()
        session, faculty_name = row
        
        if faculty_id and session.faculty_id != faculty_id:
            from app.core.exceptions import AcademicAuthorizationError
            raise AcademicAuthorizationError(message="You are not authorized to view this session report")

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

        metrics_result = await db.execute(
            select(
                func.min(AttendanceRecord.marked_at),
                func.max(AttendanceRecord.marked_at)
            ).where(AttendanceRecord.session_id == session_id)
        )
        earliest_check_in, latest_check_in = metrics_result.first()
        
        delay_result = await db.execute(
            select(
                func.avg(
                    func.extract('epoch', AttendanceRecord.marked_at) - func.extract('epoch', session.started_at)
                )
            ).where(AttendanceRecord.session_id == session_id)
        )
        avg_delay = delay_result.scalar()
        average_check_in_delay_seconds = int(avg_delay) if avg_delay is not None else None

        if session.ended_at:
            duration_delta = session.ended_at - session.started_at
            duration_minutes = max(1, int(duration_delta.total_seconds() / 60))
        else:
            now = datetime.now(timezone.utc)
            duration_minutes = max(1, int((min(now, session.expires_at) - session.started_at).total_seconds() / 60))

        fraud_types_result = await db.execute(
            select(FraudLog.fraud_type, func.count(FraudLog.id))
            .where(FraudLog.session_id == session_id)
            .group_by(FraudLog.fraud_type)
        )
        fraud_type_counts = dict(fraud_types_result.all())
        device_mismatch_attempts = fraud_type_counts.get("DEVICE_MISMATCH", 0)

        return {
            "session_id": session.id,
            "subject": session.subject_name,
            "faculty_name": faculty_name,
            "department_name": session.department_name,
            "academic_year": session.academic_year,
            "semester": session.semester,
            "division": session.division,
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
            "device_mismatch_attempts": device_mismatch_attempts,
        }

    @staticmethod
    async def get_absent_students(db: AsyncSession, session_id: UUID, faculty_id: UUID | None = None) -> list:
        from app.core.exceptions import SessionNotFoundError

        query = select(AttendanceSession).where(AttendanceSession.id == session_id)
        result = await db.execute(query)
        session = result.scalar_one_or_none()
        if session is None:
            raise SessionNotFoundError()
            
        if faculty_id and session.faculty_id != faculty_id:
            from app.core.exceptions import AcademicAuthorizationError
            raise AcademicAuthorizationError(message="You are not authorized to view this session's absent list")
            
        if not session.class_id:
            return []

        students_result = await db.execute(
            select(Student).where(Student.class_id == session.class_id)
        )
        class_students = students_result.scalars().all()
        
        records_result = await db.execute(
            select(AttendanceRecord.student_id).where(AttendanceRecord.session_id == session_id)
        )
        present_student_ids = {r[0] for r in records_result.all()}
        
        absent_students = [s for s in class_students if s.id not in present_student_ids]
        
        if not absent_students:
            return []

        from app.services.analytics_service import get_student_analytics
        
        absent_list = []
        for s in absent_students:
            student_stats = await get_student_analytics(db, student_id=s.id)
            last_att_query = select(func.max(AttendanceRecord.marked_at)).where(
                AttendanceRecord.student_id == s.id
            )
            last_date = await db.scalar(last_att_query)
            
            absent_list.append({
                "student_id": s.id,
                "student_name": s.full_name,
                "prn": s.prn,
                "roll_number": s.roll_number,
                "overall_attendance_percentage": student_stats.overall_percentage,
                "last_attendance_date": last_date
            })

        return absent_list

    @staticmethod
    async def list_sessions_history(
        db: AsyncSession,
        skip: int = 0,
        limit: int = 20,
        search: str | None = None,
        faculty_id: UUID | None = None,
        department_id: UUID | None = None,
        semester: int | None = None,
        class_id: UUID | None = None,
        classroom: str | None = None,
        status: str | None = None,
        start_date: datetime | None = None,
        end_date: datetime | None = None,
        subject: str | None = None,
    ) -> tuple[list[dict], int]:

        from app.models.faculty import Faculty
        from sqlalchemy import or_

        query = select(AttendanceSession, Faculty.full_name).outerjoin(Faculty, AttendanceSession.faculty_id == Faculty.id).order_by(desc(AttendanceSession.started_at))
        count_query = select(func.count(AttendanceSession.id)).outerjoin(Faculty, AttendanceSession.faculty_id == Faculty.id)

        if search:
            search_pattern = f"%{search}%"
            search_filter = or_(
                func.lower(AttendanceSession.subject_name).contains(search.lower()),
                func.lower(Faculty.full_name).contains(search.lower())
            )
            query = query.where(search_filter)
            count_query = count_query.where(search_filter)

        if faculty_id:
            query = query.where(AttendanceSession.faculty_id == faculty_id)
            count_query = count_query.where(AttendanceSession.faculty_id == faculty_id)
        if department_id:
            query = query.where(AttendanceSession.department_id == department_id)
            count_query = count_query.where(AttendanceSession.department_id == department_id)
        if semester:
            query = query.where(AttendanceSession.semester == semester)
            count_query = count_query.where(AttendanceSession.semester == semester)
        if class_id:
            query = query.where(AttendanceSession.class_id == class_id)
            count_query = count_query.where(AttendanceSession.class_id == class_id)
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
        rows = result.all()

        items = []
        if not rows:
            return items, total

        session_ids = [row[0].id for row in rows]
        class_ids = list({row[0].class_id for row in rows if row[0].class_id})

        # Bulk fetch attendance counts
        counts_result = await db.execute(
            select(AttendanceRecord.session_id, AttendanceRecord.status, func.count(AttendanceRecord.id))
            .where(AttendanceRecord.session_id.in_(session_ids))
            .group_by(AttendanceRecord.session_id, AttendanceRecord.status)
        )
        counts_by_session = {row[0].id: {'ON_TIME': 0, 'LATE': 0} for row in rows}
        for session_id, record_status, count in counts_result.all():
            counts_by_session[session_id][record_status] = count

        # Bulk fetch expected counts
        expected_counts = {c_id: 0 for c_id in class_ids}
        if class_ids:
            expected_result = await db.execute(
                select(Student.class_id, func.count(Student.id))
                .where(Student.class_id.in_(class_ids))
                .group_by(Student.class_id)
            )
            for class_id, count in expected_result.all():
                expected_counts[class_id] = count

        for session, faculty_name in rows:
            s_counts = counts_by_session[session.id]
            present_count = s_counts.get('ON_TIME', 0)
            late_count = s_counts.get('LATE', 0)
            
            expected_count = expected_counts.get(session.class_id, 0) if session.class_id else 0
                
            total_present = present_count + late_count
            actual_expected = max(expected_count, total_present)
            absent_count = actual_expected - total_present
            attendance_percentage = (total_present / actual_expected * 100) if actual_expected > 0 else 0.0

            items.append({
                'session_id': session.id,
                'subject_name': session.subject_name,
                'faculty_name': faculty_name,
                'department_name': session.department_name,
                'academic_year': session.academic_year,
                'semester': session.semester,
                'division': session.division,
                'classroom': session.classroom,
                'started_at': session.started_at,
                'ended_at': session.ended_at or session.expires_at,
                'present_count': present_count,
                'late_count': late_count,
                'absent_count': absent_count,
                'attendance_percentage': attendance_percentage
            })

        return items, total

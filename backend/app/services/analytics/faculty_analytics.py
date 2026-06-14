import uuid
from datetime import date
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.models.student import Student
from app.models.attendance_session import AttendanceSession
from app.models.attendance_record import AttendanceRecord
from app.models.fraud_log import FraudLog

from app.schemas.analytics import FacultyAnalytics

async def get_faculty_analytics(db: AsyncSession, faculty_id: uuid.UUID, start_date: Optional[date] = None, end_date: Optional[date] = None) -> FacultyAnalytics:
    sess_c = await db.scalar(select(func.count(AttendanceSession.id)).where(AttendanceSession.faculty_id == faculty_id)) or 0
    stmt_sr = select(func.count(func.distinct(AttendanceRecord.student_id))).select_from(AttendanceRecord).join(AttendanceSession).where(AttendanceSession.faculty_id == faculty_id)
    stud_reached = await db.scalar(stmt_sr) or 0
    
    stmt_att_count = select(func.count(AttendanceRecord.id)).select_from(AttendanceRecord).join(AttendanceSession).where(AttendanceSession.faculty_id == faculty_id)
    tot_att = await db.scalar(stmt_att_count) or 0
    avg_sess_att = tot_att / sess_c if sess_c > 0 else 0.0
    
    stmt_class_sz = select(Student.class_id, func.count(Student.id)).group_by(Student.class_id)
    class_sizes = {c_id: count for c_id, count in (await db.execute(stmt_class_sz)).all() if c_id}
    
    stmt_sessions = select(AttendanceSession.class_id).where(AttendanceSession.faculty_id == faculty_id)
    expected_att = sum([class_sizes.get(row[0], 0) for row in (await db.execute(stmt_sessions)).all() if row[0]])
    att_pct = (tot_att / expected_att * 100) if expected_att > 0 else 0.0
    
    stmt_fraud = select(func.count(FraudLog.id)).where(FraudLog.session_id.in_(select(AttendanceSession.id).where(AttendanceSession.faculty_id == faculty_id)))
    fraud_incidents = await db.scalar(stmt_fraud) or 0
    return FacultyAnalytics(
        sessions_conducted=sess_c,
        students_reached=stud_reached,
        average_attendance_percentage=round(att_pct, 2),
        avg_session_attendance=round(avg_sess_att, 2),
        fraud_incidents=fraud_incidents
    )

async def get_faculty_student_stats(db: AsyncSession, faculty_id: uuid.UUID, skip: int = 0, limit: int = 10000, start_date: Optional[date] = None, end_date: Optional[date] = None, subject_name: Optional[str] = None):
    stmt_classes = select(AttendanceSession.class_id).where(AttendanceSession.faculty_id == faculty_id)
    if subject_name:
        stmt_classes = stmt_classes.where(AttendanceSession.subject_name.ilike(f"%{subject_name}%"))
    stmt_classes = stmt_classes.distinct()
    class_ids_res = await db.execute(stmt_classes)
    class_ids = [r[0] for r in class_ids_res.all() if r[0]]
    
    if not class_ids:
        return [], 0
        
    stmt_students = select(Student).where(Student.class_id.in_(class_ids)).offset(skip).limit(limit)
    students = (await db.execute(stmt_students)).scalars().all()
    
    if not students:
        return [], 0
        
    stmt_sess = select(AttendanceSession.class_id, func.count(AttendanceSession.id)).where(AttendanceSession.faculty_id == faculty_id)
    if start_date:
        stmt_sess = stmt_sess.where(func.date(AttendanceSession.started_at) >= start_date)
    if end_date:
        stmt_sess = stmt_sess.where(func.date(AttendanceSession.started_at) <= end_date)
    if subject_name:
        stmt_sess = stmt_sess.where(AttendanceSession.subject_name.ilike(f"%{subject_name}%"))
    stmt_sess = stmt_sess.group_by(AttendanceSession.class_id)
    sess_counts = dict((await db.execute(stmt_sess)).all())
    
    stmt_att = select(
        AttendanceRecord.student_id, AttendanceRecord.status, func.count(AttendanceRecord.id)
    ).join(AttendanceSession, AttendanceRecord.session_id == AttendanceSession.id).where(
        AttendanceSession.faculty_id == faculty_id, AttendanceRecord.student_id.in_([s.id for s in students])
    )
    if start_date:
        stmt_att = stmt_att.where(func.date(AttendanceSession.started_at) >= start_date)
    if end_date:
        stmt_att = stmt_att.where(func.date(AttendanceSession.started_at) <= end_date)
    if subject_name:
        stmt_att = stmt_att.where(AttendanceSession.subject_name.ilike(f"%{subject_name}%"))
    stmt_att = stmt_att.group_by(AttendanceRecord.student_id, AttendanceRecord.status)
    
    att_data = {}
    for st_id, status, count in (await db.execute(stmt_att)).all():
        if st_id not in att_data:
            att_data[st_id] = {"ON_TIME": 0, "LATE": 0}
        att_data[st_id][status] = count
        
    result = []
    for s in students:
        expected = sess_counts.get(s.class_id, 0)
        my_att = att_data.get(s.id, {"ON_TIME": 0, "LATE": 0})
        present = my_att.get("ON_TIME", 0)
        late = my_att.get("LATE", 0)
        attended = min(expected, present + late)
        absent = max(0, expected - attended)
        pct = round(min(100.0, (attended / expected * 100) if expected > 0 else 0.0), 2)
        
        result.append({
            "student_id": s.id,
            "prn": s.prn,
            "roll_number": s.roll_number,
            "full_name": s.full_name,
            "expected_sessions": expected,
            "present_sessions": present,
            "late_sessions": late,
            "absent_sessions": absent,
            "attendance_percentage": pct
        })
        
    total_count = await db.scalar(select(func.count(Student.id)).where(Student.class_id.in_(class_ids))) or 0
    return result, total_count

import uuid
from datetime import date
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.models.student import Student
from app.models.attendance_session import AttendanceSession
from app.models.attendance_record import AttendanceRecord

from app.schemas.analytics import StudentAnalyticsSummary, SubjectAttendanceDetail
from fastapi import HTTPException

async def get_student_analytics(db: AsyncSession, student_id: uuid.UUID, current_user_id: uuid.UUID = None, role: str = None, start_date: Optional[date] = None, end_date: Optional[date] = None) -> StudentAnalyticsSummary:
    student = await db.scalar(select(Student).where(Student.id == student_id))
    if not student:
        return StudentAnalyticsSummary(overall_expected=0, overall_present=0, overall_late=0, overall_absent=0, overall_percentage=0.0, risk_status="Critical", subjects=[])
        
    if role == "FACULTY":
        if not student.class_id:
            raise HTTPException(status_code=403, detail="Not authorized to view this student")
        faculty_teaches = await db.scalar(select(AttendanceSession.id).where(
            AttendanceSession.class_id == student.class_id,
            AttendanceSession.faculty_id == current_user_id
        ).limit(1))
        if not faculty_teaches:
            raise HTTPException(status_code=403, detail="Not authorized to view this student")

    if student.class_id:
        stmt_tot = select(func.count(AttendanceSession.id)).where(AttendanceSession.class_id == student.class_id)
        if start_date:
            stmt_tot = stmt_tot.where(func.date(AttendanceSession.started_at) >= start_date)
        if end_date:
            stmt_tot = stmt_tot.where(func.date(AttendanceSession.started_at) <= end_date)
        tot_sessions = await db.scalar(stmt_tot) or 0
    else:
        tot_sessions = 0
        
    # Get attendance grouped by status to calculate present and late
    stmt_att_status = select(AttendanceRecord.status, func.count(AttendanceRecord.id)).join(AttendanceSession, AttendanceRecord.session_id == AttendanceSession.id).where(AttendanceRecord.student_id == student_id)
    if start_date:
        stmt_att_status = stmt_att_status.where(func.date(AttendanceSession.started_at) >= start_date)
    if end_date:
        stmt_att_status = stmt_att_status.where(func.date(AttendanceSession.started_at) <= end_date)
    stmt_att_status = stmt_att_status.group_by(AttendanceRecord.status)
    att_status_counts = dict((await db.execute(stmt_att_status)).all())
    
    present_sessions = att_status_counts.get("ON_TIME", 0)
    late_sessions = att_status_counts.get("LATE", 0)
    attended = min(tot_sessions, present_sessions + late_sessions)
    missed = max(0, tot_sessions - attended)
    pct = min(100.0, (attended / tot_sessions * 100) if tot_sessions > 0 else 0.0)
    
    risk_status = "Critical"
    if pct >= 90:
        risk_status = "Excellent"
    elif pct >= 75:
        risk_status = "Normal"
    elif pct >= 60:
        risk_status = "Warning"
        
    # Subject breakdown
    subjects = []
    if student.class_id:
        stmt_sess_sub = select(AttendanceSession.subject_name, func.count(AttendanceSession.id)).where(AttendanceSession.class_id == student.class_id).group_by(AttendanceSession.subject_name)
        sess_subs = dict((await db.execute(stmt_sess_sub)).all())
        
        stmt_att_sub = select(AttendanceSession.subject_name, AttendanceRecord.status, func.count(AttendanceRecord.id)).join(
            AttendanceSession, AttendanceRecord.session_id == AttendanceSession.id
        ).where(AttendanceRecord.student_id == student_id).group_by(AttendanceSession.subject_name, AttendanceRecord.status)
        
        att_sub_records = (await db.execute(stmt_att_sub)).all()
        att_subs = {}
        for sub, status, count in att_sub_records:
            if sub not in att_subs:
                att_subs[sub] = {"ON_TIME": 0, "LATE": 0}
            att_subs[sub][status] = count
        
        for sub, expected in sess_subs.items():
            sub_att = att_subs.get(sub, {"ON_TIME": 0, "LATE": 0})
            sub_present = sub_att.get("ON_TIME", 0)
            sub_late = sub_att.get("LATE", 0)
            sub_attended = min(expected, sub_present + sub_late)
            sub_absent = max(0, expected - sub_attended)
            sub_pct = min(100.0, (sub_attended / expected * 100) if expected > 0 else 0.0)
            subjects.append(SubjectAttendanceDetail(
                subject_name=sub or "Unknown",
                attendance_percentage=round(sub_pct, 2),
                expected_sessions=expected,
                present_sessions=sub_present,
                late_sessions=sub_late,
                absent_sessions=sub_absent
            ))
            
    return StudentAnalyticsSummary(
        overall_expected=tot_sessions,
        overall_present=present_sessions,
        overall_late=late_sessions,
        overall_absent=missed,
        overall_percentage=round(pct, 2),
        risk_status=risk_status,
        subjects=subjects
    )

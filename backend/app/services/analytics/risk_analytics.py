import uuid
from datetime import date
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.models.attendance_session import AttendanceSession
from app.models.attendance_record import AttendanceRecord
from app.models.fraud_log import FraudLog

from app.schemas.analytics import ClassroomAnalyticsResponse, ClassroomAnalyticsItem

async def get_classroom_analytics(db: AsyncSession, role: str = "ADMIN", faculty_id: uuid.UUID | None = None, start_date: Optional[date] = None, end_date: Optional[date] = None) -> ClassroomAnalyticsResponse:
    stmt = select(
        AttendanceSession.classroom,
        func.count(func.distinct(AttendanceSession.id)),
        func.count(AttendanceRecord.id)
    ).outerjoin(AttendanceRecord, AttendanceRecord.session_id == AttendanceSession.id)
    if role == "FACULTY" and faculty_id:
        stmt = stmt.where(AttendanceSession.faculty_id == faculty_id)
    if start_date:
        stmt = stmt.where(func.date(AttendanceSession.started_at) >= start_date)
    if end_date:
        stmt = stmt.where(func.date(AttendanceSession.started_at) <= end_date)
    stmt = stmt.group_by(AttendanceSession.classroom)
    res = await db.execute(stmt)
    
    stmt_fraud = select(
        AttendanceSession.classroom,
        func.count(FraudLog.id)
    ).select_from(FraudLog).join(AttendanceSession, FraudLog.session_id == AttendanceSession.id)
    if role == "FACULTY" and faculty_id:
        stmt_fraud = stmt_fraud.where(AttendanceSession.faculty_id == faculty_id)
    if start_date:
        stmt_fraud = stmt_fraud.where(func.date(AttendanceSession.started_at) >= start_date)
    if end_date:
        stmt_fraud = stmt_fraud.where(func.date(AttendanceSession.started_at) <= end_date)
    stmt_fraud = stmt_fraud.group_by(AttendanceSession.classroom)
    fraud_res = dict((await db.execute(stmt_fraud)).all())
    
    classrooms = []
    for cls_name, s_count, a_count in res.all():
        if not cls_name:
            continue
        expected = s_count * 60 
        pct = (a_count / expected * 100) if expected > 0 else 0.0
        
        classrooms.append(ClassroomAnalyticsItem(
            classroom=cls_name,
            sessions_per_classroom=s_count,
            attendance_percentage=round(pct, 2),
            fraud_attempts=fraud_res.get(cls_name, 0)
        ))
        
    return ClassroomAnalyticsResponse(classrooms=classrooms)

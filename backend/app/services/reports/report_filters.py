from sqlalchemy.sql.selectable import Select
from datetime import date
from sqlalchemy import func
from typing import Optional
from app.models.attendance_session import AttendanceSession

def apply_date_and_subject_filters(
    stmt: Select,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    subject_name: Optional[str] = None
) -> Select:
    if start_date:
        stmt = stmt.where(func.date(AttendanceSession.started_at) >= start_date)
    if end_date:
        stmt = stmt.where(func.date(AttendanceSession.started_at) <= end_date)
    if subject_name:
        stmt = stmt.where(AttendanceSession.subject_name.ilike(f"%{subject_name}%"))
    return stmt

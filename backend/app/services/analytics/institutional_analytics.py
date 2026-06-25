import uuid
from datetime import datetime, timedelta, timezone, date
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, case, extract

from app.models.student import Student
from app.models.faculty import Faculty
from app.models.department import Department
from app.models.attendance_session import AttendanceSession
from app.models.attendance_record import AttendanceRecord
from app.models.fraud_log import FraudLog
from app.models.device import DeviceRegistry

from app.schemas.analytics import (
    InstitutionalAnalytics,
    DepartmentAnalyticsResponse,
    DepartmentAnalytics,
    SubjectAnalyticsResponse,
    SubjectAnalyticsItem,
    TrendData
)

async def get_institutional_analytics(db: AsyncSession, start_date: Optional[date] = None, end_date: Optional[date] = None) -> InstitutionalAnalytics:
    today = datetime.now(timezone.utc).date()
    week_start = today - timedelta(days=today.weekday())
    month_start = today.replace(day=1)

    total_students = await db.scalar(select(func.count(Student.id)))
    total_faculty = await db.scalar(select(func.count(Faculty.id)))
    total_departments = await db.scalar(select(func.count(Department.id)))

    stmt_sessions = select(
        func.count(AttendanceSession.id),
        func.sum(case((AttendanceSession.is_active == True, 1), else_=0))
    )
    res_sess = await db.execute(stmt_sessions)
    total_sessions, active_sessions = res_sess.one_or_none() or (0, 0)

    stmt_att = select(
        func.sum(case((func.date(AttendanceRecord.marked_at) == today, 1), else_=0)),
        func.sum(case((func.date(AttendanceRecord.marked_at) >= week_start, 1), else_=0)),
        func.sum(case((func.date(AttendanceRecord.marked_at) >= month_start, 1), else_=0))
    )
    res_att = await db.execute(stmt_att)
    att_today, att_week, att_month = res_att.one_or_none() or (0, 0, 0)

    stmt_fraud = select(
        func.sum(case((func.date(FraudLog.logged_at) == today, 1), else_=0)),
        func.sum(case((func.date(FraudLog.logged_at) >= week_start, 1), else_=0)),
        func.sum(case((func.date(FraudLog.logged_at) >= month_start, 1), else_=0))
    )
    res_fraud = await db.execute(stmt_fraud)
    fraud_today, fraud_week, fraud_month = res_fraud.one_or_none() or (0, 0, 0)

    # Trends
    sevendays_ago = today - timedelta(days=7)
    stmt_daily = select(
        func.date(AttendanceRecord.marked_at).label("d"),
        func.count(AttendanceRecord.id)
    ).where(func.date(AttendanceRecord.marked_at) >= sevendays_ago).group_by(func.date(AttendanceRecord.marked_at)).order_by("d")
    daily_res = await db.execute(stmt_daily)
    daily_trend = [TrendData(date=str(row[0]), count=row[1]) for row in daily_res.all()]

    stmt_weekly = select(
        extract('week', AttendanceRecord.marked_at).label("w"),
        func.count(AttendanceRecord.id)
    ).group_by("w").order_by("w")
    weekly_res = await db.execute(stmt_weekly)
    weekly_trend = [TrendData(date=f"Week {int(row[0])}", count=row[1]) for row in weekly_res.all()]

    stmt_monthly = select(
        extract('month', AttendanceRecord.marked_at).label("m"),
        func.count(AttendanceRecord.id)
    ).group_by("m").order_by("m")
    monthly_res = await db.execute(stmt_monthly)
    monthly_trend = [TrendData(date=f"Month {int(row[0])}", count=row[1]) for row in monthly_res.all()]

    stmt_method = select(
        func.sum(case((AttendanceRecord.attendance_method == "QR", 1), else_=0)),
        func.sum(case((AttendanceRecord.attendance_method == "BLE", 1), else_=0))
    )
    res_method = await db.execute(stmt_method)
    qr_count, ble_count = res_method.one_or_none() or (0, 0)

    stmt_device = select(
        func.date(DeviceRegistry.registered_at).label("d"),
        func.count(DeviceRegistry.id)
    ).where(func.date(DeviceRegistry.registered_at) >= sevendays_ago).group_by(func.date(DeviceRegistry.registered_at)).order_by("d")
    device_res = await db.execute(stmt_device)
    device_trend = [TrendData(date=str(row[0]), count=row[1]) for row in device_res.all()]

    return InstitutionalAnalytics(
        total_students=total_students or 0,
        total_faculty=total_faculty or 0,
        total_departments=total_departments or 0,
        total_sessions=total_sessions or 0,
        active_sessions=active_sessions or 0,
        attendance_today=att_today or 0,
        attendance_this_week=att_week or 0,
        attendance_this_month=att_month or 0,
        fraud_alerts_today=fraud_today or 0,
        fraud_alerts_this_week=fraud_week or 0,
        fraud_alerts_this_month=fraud_month or 0,
        qr_count=qr_count or 0,
        ble_count=ble_count or 0,
        daily_attendance_trend=daily_trend,
        weekly_attendance_trend=weekly_trend,
        monthly_attendance_trend=monthly_trend,
        device_registration_trend=device_trend
    )

async def get_department_analytics(db: AsyncSession, start_date: Optional[date] = None, end_date: Optional[date] = None) -> DepartmentAnalyticsResponse:
    depts = (await db.execute(select(Department.id, Department.name))).all()
    st_counts = (await db.execute(select(Student.department_id, func.count(Student.id)).group_by(Student.department_id))).all()
    st_map = {str(d_id): count for d_id, count in st_counts if d_id}
    
    sess_counts = (await db.execute(select(AttendanceSession.department_id, func.count(AttendanceSession.id)).group_by(AttendanceSession.department_id))).all()
    sess_map = {str(d_id): count for d_id, count in sess_counts if d_id}
    
    stmt_att = select(Student.department_id, func.count(AttendanceRecord.id)).select_from(AttendanceRecord).join(Student, AttendanceRecord.student_id == Student.id).group_by(Student.department_id)
    att_counts = (await db.execute(stmt_att)).all()
    att_map = {str(d_id): count for d_id, count in att_counts if d_id}

    stmt_fraud = select(Student.department_id, func.count(FraudLog.id)).select_from(FraudLog).join(Student, FraudLog.student_id == Student.id).group_by(Student.department_id)
    fraud_counts = (await db.execute(stmt_fraud)).all()
    fraud_map = {str(d_id): count for d_id, count in fraud_counts if d_id}

    dept_analytics = []
    for d_id, d_name in depts:
        did = str(d_id)
        sc = st_map.get(did, 0)
        sec = sess_map.get(did, 0)
        ac = att_map.get(did, 0)
        fc = fraud_map.get(did, 0)
        expected = sc * sec
        att_pct = (ac / expected * 100.0) if expected > 0 else 0.0
        
        dept_analytics.append(DepartmentAnalytics(
            department_id=did,
            department_name=d_name,
            attendance_percentage=round(att_pct, 2),
            session_count=sec,
            student_count=sc,
            fraud_count=fc
        ))

    if not dept_analytics:
        return DepartmentAnalyticsResponse(departments=[], highest_attendance_department=None, lowest_attendance_department=None)
    
    highest = max(dept_analytics, key=lambda x: x.attendance_percentage)
    lowest = min(dept_analytics, key=lambda x: x.attendance_percentage)

    return DepartmentAnalyticsResponse(
        departments=dept_analytics,
        highest_attendance_department=highest,
        lowest_attendance_department=lowest
    )

async def get_subject_analytics(db: AsyncSession, role: str = "ADMIN", faculty_id: uuid.UUID | None = None, start_date: Optional[date] = None, end_date: Optional[date] = None) -> SubjectAnalyticsResponse:
    stmt = select(
        AttendanceSession.subject_name,
        func.count(func.distinct(AttendanceSession.id)),
        func.count(AttendanceRecord.id)
    ).outerjoin(AttendanceRecord, AttendanceRecord.session_id == AttendanceSession.id)
    
    if role == "FACULTY" and faculty_id:
        stmt = stmt.where(AttendanceSession.faculty_id == faculty_id)
    if start_date:
        stmt = stmt.where(func.date(AttendanceSession.started_at) >= start_date)
    if end_date:
        stmt = stmt.where(func.date(AttendanceSession.started_at) <= end_date)
        
    stmt = stmt.group_by(AttendanceSession.subject_name)
    res = await db.execute(stmt)
    
    stmt_sess_class = select(AttendanceSession.subject_name, AttendanceSession.class_id)
    if role == "FACULTY" and faculty_id:
        stmt_sess_class = stmt_sess_class.where(AttendanceSession.faculty_id == faculty_id)
    if start_date:
        stmt_sess_class = stmt_sess_class.where(func.date(AttendanceSession.started_at) >= start_date)
    if end_date:
        stmt_sess_class = stmt_sess_class.where(func.date(AttendanceSession.started_at) <= end_date)
    sess_classes = (await db.execute(stmt_sess_class)).all()
    
    stmt_class_sz = select(Student.class_id, func.count(Student.id)).group_by(Student.class_id)
    class_sizes = {c_id: count for c_id, count in (await db.execute(stmt_class_sz)).all() if c_id}
    
    expected_by_sub = {}
    for sub, c_id in sess_classes:
        expected_by_sub[sub] = expected_by_sub.get(sub, 0) + class_sizes.get(c_id, 0)
        
    subjects = []
    for sub, s_count, a_count in res.all():
        expected = expected_by_sub.get(sub, 0)
        pct = (a_count / expected * 100) if expected > 0 else 0
        subjects.append(SubjectAnalyticsItem(
            subject_name=sub,
            attendance_percentage=round(pct, 2),
            session_count=s_count
        ))
        
    subjects.sort(key=lambda x: x.attendance_percentage, reverse=True)
    
    return SubjectAnalyticsResponse(
        top_attendance_subjects=subjects[:5],
        lowest_attendance_subjects=subjects[-5:] if len(subjects) >= 5 else subjects[::-1],
        attendance_by_subject=subjects,
        session_counts_by_subject=sorted(subjects, key=lambda x: x.session_count, reverse=True)
    )

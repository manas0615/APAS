import uuid
from datetime import datetime, timedelta, timezone
from typing import List, Dict, Any, Optional

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, case, extract, desc, text
from sqlalchemy.orm import joinedload

from app.models.student import Student
from app.models.faculty import Faculty
from app.models.department import Department
from app.models.attendance_session import AttendanceSession
from app.models.attendance_record import AttendanceRecord
from app.models.fraud_log import FraudLog
from app.models.classroom import Classroom

from app.schemas.analytics import (
    InstitutionalAnalytics,
    DepartmentAnalyticsResponse,
    DepartmentAnalytics,
    FacultyAnalytics,
    SubjectAnalyticsResponse,
    SubjectAnalyticsItem,
    ClassroomAnalyticsResponse,
    ClassroomAnalyticsItem,
    GeofenceAnalytics,
    StudentAnalytics,
    TrendData
)

async def get_institutional_analytics(db: AsyncSession) -> InstitutionalAnalytics:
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
        daily_attendance_trend=daily_trend,
        weekly_attendance_trend=weekly_trend,
        monthly_attendance_trend=monthly_trend
    )

async def get_department_analytics(db: AsyncSession) -> DepartmentAnalyticsResponse:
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

async def get_faculty_analytics(db: AsyncSession, faculty_id: uuid.UUID) -> FacultyAnalytics:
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
    
    stmt_geo_v_fraud = select(func.count(FraudLog.id)).where(
        FraudLog.session_id.in_(select(AttendanceSession.id).where(AttendanceSession.faculty_id == faculty_id)),
        FraudLog.fraud_type == 'GEOFENCE_VIOLATION'
    )
    geo_v = await db.scalar(stmt_geo_v_fraud) or 0

    return FacultyAnalytics(
        sessions_conducted=sess_c,
        students_reached=stud_reached,
        average_attendance_percentage=round(att_pct, 2),
        avg_session_attendance=round(avg_sess_att, 2),
        fraud_incidents=fraud_incidents,
        geofence_violations=geo_v
    )

async def get_subject_analytics(db: AsyncSession, role: str = "ADMIN", faculty_id: uuid.UUID | None = None) -> SubjectAnalyticsResponse:
    stmt = select(
        AttendanceSession.subject_name,
        func.count(func.distinct(AttendanceSession.id)),
        func.count(AttendanceRecord.id)
    ).outerjoin(AttendanceRecord, AttendanceRecord.session_id == AttendanceSession.id)
    
    if role == "FACULTY" and faculty_id:
        stmt = stmt.where(AttendanceSession.faculty_id == faculty_id)
        
    stmt = stmt.group_by(AttendanceSession.subject_name)
    res = await db.execute(stmt)
    
    stmt_sess_class = select(AttendanceSession.subject_name, AttendanceSession.class_id)
    if role == "FACULTY" and faculty_id:
        stmt_sess_class = stmt_sess_class.where(AttendanceSession.faculty_id == faculty_id)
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

async def get_classroom_analytics(db: AsyncSession, role: str = "ADMIN", faculty_id: uuid.UUID | None = None) -> ClassroomAnalyticsResponse:
    stmt = select(
        AttendanceSession.classroom,
        func.count(func.distinct(AttendanceSession.id)),
        func.count(AttendanceRecord.id)
    ).outerjoin(AttendanceRecord, AttendanceRecord.session_id == AttendanceSession.id)
    if role == "FACULTY" and faculty_id:
        stmt = stmt.where(AttendanceSession.faculty_id == faculty_id)
    stmt = stmt.group_by(AttendanceSession.classroom)
    res = await db.execute(stmt)
    
    stmt_fraud = select(
        AttendanceSession.classroom,
        func.count(FraudLog.id)
    ).select_from(FraudLog).join(AttendanceSession, FraudLog.session_id == AttendanceSession.id)
    if role == "FACULTY" and faculty_id:
        stmt_fraud = stmt_fraud.where(AttendanceSession.faculty_id == faculty_id)
    stmt_fraud = stmt_fraud.group_by(AttendanceSession.classroom)
    fraud_res = dict((await db.execute(stmt_fraud)).all())
    
    stmt_geo = select(
        AttendanceSession.classroom,
        func.count(FraudLog.id)
    ).select_from(FraudLog).join(AttendanceSession, FraudLog.session_id == AttendanceSession.id).where(FraudLog.fraud_type == 'GEOFENCE_VIOLATION')
    if role == "FACULTY" and faculty_id:
        stmt_geo = stmt_geo.where(AttendanceSession.faculty_id == faculty_id)
    stmt_geo = stmt_geo.group_by(AttendanceSession.classroom)
    geo_res = dict((await db.execute(stmt_geo)).all())
    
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
            geofence_violations=geo_res.get(cls_name, 0),
            fraud_attempts=fraud_res.get(cls_name, 0)
        ))
        
    return ClassroomAnalyticsResponse(classrooms=classrooms)

from app.schemas.analytics import GeofenceMetrics, GeofenceFacultyBreakdown, GeofenceClassroomBreakdown, GeofenceDepartmentBreakdown

async def get_geofence_analytics(db: AsyncSession) -> GeofenceAnalytics:
    stmt_att = select(
        Department.id, Department.name, AttendanceSession.classroom, Faculty.id, AttendanceRecord.validation_mode, func.count(AttendanceRecord.id)
    ).select_from(AttendanceRecord).join(AttendanceSession, AttendanceRecord.session_id == AttendanceSession.id).join(Department, AttendanceSession.department_id == Department.id).join(Faculty, AttendanceSession.faculty_id == Faculty.id).group_by(Department.id, Department.name, AttendanceSession.classroom, Faculty.id, AttendanceRecord.validation_mode)
    
    stmt_fraud = select(
        Department.id, Department.name, AttendanceSession.classroom, Faculty.id, FraudLog.fraud_type, func.count(FraudLog.id)
    ).select_from(FraudLog).join(AttendanceSession, FraudLog.session_id == AttendanceSession.id).join(Department, AttendanceSession.department_id == Department.id).join(Faculty, AttendanceSession.faculty_id == Faculty.id).group_by(Department.id, Department.name, AttendanceSession.classroom, Faculty.id, FraudLog.fraud_type)

    att_res = (await db.execute(stmt_att)).all()
    fraud_res = (await db.execute(stmt_fraud)).all()

    tree = {}
    inst_metrics = GeofenceMetrics()

    def get_node(d_id, d_name, cls_name, f_id):
        if d_id not in tree:
            tree[d_id] = {'name': d_name, 'metrics': GeofenceMetrics(), 'classrooms': {}}
        if cls_name not in tree[d_id]['classrooms']:
            tree[d_id]['classrooms'][cls_name] = {'metrics': GeofenceMetrics(), 'faculty': {}}
        if f_id not in tree[d_id]['classrooms'][cls_name]['faculty']:
            tree[d_id]['classrooms'][cls_name]['faculty'][f_id] = {'name': str(f_id), 'metrics': GeofenceMetrics()}
        return tree[d_id]['classrooms'][cls_name]['faculty'][f_id]['metrics'], tree[d_id]['classrooms'][cls_name]['metrics'], tree[d_id]['metrics']

    for d_id, d_name, cls_name, f_id, mode, count in att_res:
        cls_name = cls_name or "Unknown"
        f_m, c_m, d_m = get_node(str(d_id), d_name, cls_name, str(f_id))
        attr_map = {'POLYGON': 'polygon_accepted_count', 'FALLBACK_CIRCLE': 'fallback_circle_accepted_count', 'LEGACY_CIRCLE': 'legacy_circle_accepted_count'}
        if mode in attr_map:
            attr = attr_map[mode]
            setattr(f_m, attr, getattr(f_m, attr) + count)
            setattr(c_m, attr, getattr(c_m, attr) + count)
            setattr(d_m, attr, getattr(d_m, attr) + count)
            setattr(inst_metrics, attr, getattr(inst_metrics, attr) + count)

    for d_id, d_name, cls_name, f_id, f_type, count in fraud_res:
        cls_name = cls_name or "Unknown"
        f_m, c_m, d_m = get_node(str(d_id), d_name, cls_name, str(f_id))
        attr_map = {
            'GEOFENCE_VIOLATION': 'geofence_violations',
            'MOCK_LOCATION_DETECTED': 'mock_location_attempts',
            'LOW_GPS_ACCURACY': 'low_accuracy_attempts',
            'LOCATION_DATA_MISSING': 'location_missing_attempts',
            'DEVICE_MISMATCH': 'device_mismatch_attempts'
        }
        if f_type in attr_map:
            attr = attr_map[f_type]
            setattr(f_m, attr, getattr(f_m, attr) + count)
            setattr(c_m, attr, getattr(c_m, attr) + count)
            setattr(d_m, attr, getattr(d_m, attr) + count)
            setattr(inst_metrics, attr, getattr(inst_metrics, attr) + count)

    depts = []
    for d_id, d_data in tree.items():
        cls_list = []
        for cls_name, cls_data in d_data['classrooms'].items():
            fac_list = []
            for f_id, f_data in cls_data['faculty'].items():
                fac_list.append(GeofenceFacultyBreakdown(faculty_id=f_id, faculty_name=f_data['name'], metrics=f_data['metrics']))
            cls_list.append(GeofenceClassroomBreakdown(classroom=cls_name, faculty=fac_list, metrics=cls_data['metrics']))
        depts.append(GeofenceDepartmentBreakdown(department_id=d_id, department_name=d_data['name'], classrooms=cls_list, metrics=d_data['metrics']))

    return GeofenceAnalytics(institution_metrics=inst_metrics, departments=depts)


class AnalyticsService:
    @staticmethod
    async def get_faculty_student_stats(db: AsyncSession, faculty_id: uuid.UUID, skip: int = 0, limit: int = 10000):
        stmt_classes = select(AttendanceSession.class_id).where(AttendanceSession.faculty_id == faculty_id).distinct()
        class_ids_res = await db.execute(stmt_classes)
        class_ids = [r[0] for r in class_ids_res.all() if r[0]]
        
        if not class_ids:
            return [], 0
            
        stmt_students = select(Student).where(Student.class_id.in_(class_ids)).offset(skip).limit(limit)
        students = (await db.execute(stmt_students)).scalars().all()
        
        if not students:
            return [], 0
            
        stmt_sess = select(AttendanceSession.class_id, func.count(AttendanceSession.id)).where(AttendanceSession.faculty_id == faculty_id).group_by(AttendanceSession.class_id)
        sess_counts = dict((await db.execute(stmt_sess)).all())
        
        stmt_att = select(
            AttendanceRecord.student_id, AttendanceRecord.status, func.count(AttendanceRecord.id)
        ).join(AttendanceSession, AttendanceRecord.session_id == AttendanceSession.id).where(
            AttendanceSession.faculty_id == faculty_id, AttendanceRecord.student_id.in_([s.id for s in students])
        ).group_by(AttendanceRecord.student_id, AttendanceRecord.status)
        
        att_data = {}
        for st_id, status, count in (await db.execute(stmt_att)).all():
            if st_id not in att_data:
                att_data[st_id] = {"PRESENT": 0, "LATE": 0}
            att_data[st_id][status] = count
            
        result = []
        for s in students:
            expected = sess_counts.get(s.class_id, 0)
            my_att = att_data.get(s.id, {"PRESENT": 0, "LATE": 0})
            present = my_att.get("PRESENT", 0)
            late = my_att.get("LATE", 0)
            absent = max(0, expected - (present + late))
            pct = round(((present + late) / expected * 100), 2) if expected > 0 else 0.0
            
            result.append({
                "student_id": s.id,
                "prn": s.prn,
                "full_name": s.full_name,
                "expected_sessions": expected,
                "present_sessions": present,
                "late_sessions": late,
                "absent_sessions": absent,
                "attendance_percentage": pct
            })
            
        total_count = await db.scalar(select(func.count(Student.id)).where(Student.class_id.in_(class_ids))) or 0
        return result, total_count

from fastapi import HTTPException

async def get_student_analytics(db: AsyncSession, student_id: uuid.UUID, current_user_id: uuid.UUID = None, role: str = None) -> StudentAnalytics:
    student = await db.scalar(select(Student).where(Student.id == student_id))
    if not student:
        return StudentAnalytics(attendance_percentage=0, sessions_attended=0, sessions_missed=0, consecutive_absences=0, fraud_attempts=0, geofence_violations=0)
        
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
        tot_sessions = await db.scalar(stmt_tot) or 0
    else:
        tot_sessions = 0
        
    stmt_att = select(func.count(AttendanceRecord.id)).where(AttendanceRecord.student_id == student_id)
    attended = await db.scalar(stmt_att) or 0
    
    missed = max(0, tot_sessions - attended)
    pct = (attended / tot_sessions * 100) if tot_sessions > 0 else 0.0
    
    stmt_fraud = select(func.count(FraudLog.id)).where(FraudLog.student_id == student_id)
    fraud = await db.scalar(stmt_fraud) or 0
    
    stmt_geo = select(func.count(FraudLog.id)).where(FraudLog.student_id == student_id, FraudLog.fraud_type == 'GEOFENCE_VIOLATION')
    geo = await db.scalar(stmt_geo) or 0
    
    consecutive = 0
    if student.class_id:
        stmt_recent = select(AttendanceSession.id).where(AttendanceSession.class_id == student.class_id).order_by(desc(AttendanceSession.started_at)).limit(10)
        recent_sessions = (await db.execute(stmt_recent)).scalars().all()
        
        stmt_my_att = select(AttendanceRecord.session_id).where(AttendanceRecord.student_id == student_id, AttendanceRecord.session_id.in_(recent_sessions))
        my_atts = set((await db.execute(stmt_my_att)).scalars().all())
        
        for sess in recent_sessions:
            if sess not in my_atts:
                consecutive += 1
            else:
                break
                
    return StudentAnalytics(
        attendance_percentage=round(pct, 2),
        sessions_attended=attended,
        sessions_missed=missed,
        consecutive_absences=consecutive,
        fraud_attempts=fraud,
        geofence_violations=geo
    )

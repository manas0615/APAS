import uuid
from typing import Optional
from datetime import date
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.models.student import Student
from app.models.attendance_session import AttendanceSession
from app.models.attendance_record import AttendanceRecord
from app.schemas.reports import (
    FacultyReportResponse, StudentReportResponse,
    ReportSummary, ReportTrendData, ReportSubjectData, ReportStudentData
)
from .report_filters import apply_date_and_subject_filters

class ReportBuilder:
    @staticmethod
    async def get_faculty_report_data(
        db: AsyncSession, faculty_id: uuid.UUID, start_date: Optional[date] = None, end_date: Optional[date] = None, subject_name: Optional[str] = None
    ) -> FacultyReportResponse:
        
        stmt_sess = select(AttendanceSession.id).where(AttendanceSession.faculty_id == faculty_id)
        stmt_sess = apply_date_and_subject_filters(stmt_sess, start_date, end_date, subject_name)
        sess_ids = (await db.scalars(stmt_sess)).all()

        if not sess_ids:
            return FacultyReportResponse(
                summary=ReportSummary(total_sessions=0, expected_attendance=0, present=0, late=0, absent=0, attendance_percentage=0.0),
                trend=[], subject_breakdown=[], defaulters=[], top_performers=[]
            )

        stmt_class_sz = select(Student.class_id, func.count(Student.id)).group_by(Student.class_id)
        class_sizes = {c_id: count for c_id, count in (await db.execute(stmt_class_sz)).all() if c_id}

        stmt_sessions = select(AttendanceSession.id, AttendanceSession.class_id, AttendanceSession.subject_name, AttendanceSession.started_at).where(AttendanceSession.id.in_(sess_ids))
        sessions = (await db.execute(stmt_sessions)).all()
        
        expected_attendance = 0
        expected_by_sub = {}
        for s_id, c_id, sub, s_date in sessions:
            sz = class_sizes.get(c_id, 0)
            expected_attendance += sz
            expected_by_sub[sub] = expected_by_sub.get(sub, 0) + sz

        stmt_att = select(
            AttendanceRecord.id, AttendanceRecord.status, AttendanceRecord.student_id, AttendanceSession.subject_name, func.date(AttendanceSession.started_at).label('d')
        ).join(AttendanceSession).where(AttendanceRecord.session_id.in_(sess_ids))
        records = (await db.execute(stmt_att)).all()

        present_total = 0
        late_total = 0
        
        trend_map = {}
        sub_map = {}
        student_map = {}
        
        for r_id, status, st_id, sub, d in records:
            if status == "ON_TIME":
                present_total += 1
            elif status == "LATE":
                late_total += 1
                
            d_str = str(d)
            if d_str not in trend_map:
                trend_map[d_str] = {"ON_TIME": 0, "LATE": 0}
            trend_map[d_str][status] = trend_map[d_str].get(status, 0) + 1
            
            if sub not in sub_map:
                sub_map[sub] = {"ON_TIME": 0, "LATE": 0}
            sub_map[sub][status] = sub_map[sub].get(status, 0) + 1
            
            if st_id not in student_map:
                student_map[st_id] = {"ON_TIME": 0, "LATE": 0}
            student_map[st_id][status] = student_map[st_id].get(status, 0) + 1

        absent_total = max(0, expected_attendance - (present_total + late_total))
        pct_total = min(100.0, ((present_total + late_total) / expected_attendance * 100) if expected_attendance > 0 else 0.0)

        summary = ReportSummary(
            total_sessions=len(sess_ids),
            expected_attendance=expected_attendance,
            present=present_total,
            late=late_total,
            absent=absent_total,
            attendance_percentage=round(pct_total, 2)
        )

        trend = []
        daily_expected = {}
        for s_id, c_id, sub, s_date in sessions:
            d_str = str(s_date.date())
            daily_expected[d_str] = daily_expected.get(d_str, 0) + class_sizes.get(c_id, 0)
            
        for d, atts in trend_map.items():
            exp = daily_expected.get(d, 0)
            pres = atts.get("ON_TIME", 0)
            lat = atts.get("LATE", 0)
            att = min(exp, pres + lat)
            trend.append(ReportTrendData(
                date=d,
                present=pres,
                late=lat,
                absent=max(0, exp - att),
                attendance_percentage=round((att / exp * 100) if exp > 0 else 0.0, 2)
            ))
        trend.sort(key=lambda x: x.date)

        subject_breakdown = []
        for sub, exp in expected_by_sub.items():
            atts = sub_map.get(sub, {})
            pres = atts.get("ON_TIME", 0)
            lat = atts.get("LATE", 0)
            att = min(exp, pres + lat)
            subject_breakdown.append(ReportSubjectData(
                subject_name=sub or "Unknown",
                expected=exp,
                present=pres,
                late=lat,
                absent=max(0, exp - att),
                percentage=round((att / exp * 100) if exp > 0 else 0.0, 2)
            ))

        from app.services.analytics_service import AnalyticsService
        student_stats, _ = await AnalyticsService.get_faculty_student_stats(db, faculty_id, 0, 10000, start_date, end_date, subject_name)
        
        defaulters = []
        top_performers = []
        for st in student_stats:
            sd = ReportStudentData(
                student_id=str(st['student_id']),
                prn=st['prn'],
                full_name=st['full_name'],
                attendance_percentage=st['attendance_percentage']
            )
            if st['attendance_percentage'] < 75.0:
                defaulters.append(sd)
            elif st['attendance_percentage'] > 90.0:
                top_performers.append(sd)
                
        defaulters.sort(key=lambda x: x.attendance_percentage)
        top_performers.sort(key=lambda x: x.attendance_percentage, reverse=True)

        return FacultyReportResponse(
            summary=summary,
            trend=trend,
            subject_breakdown=subject_breakdown,
            defaulters=defaulters,
            top_performers=top_performers
        )

    @staticmethod
    async def get_student_report_data(
        db: AsyncSession, student_id: uuid.UUID, start_date: Optional[date] = None, end_date: Optional[date] = None, subject_name: Optional[str] = None
    ) -> StudentReportResponse:
        from app.services.analytics_service import get_student_analytics
        stats = await get_student_analytics(db, student_id, start_date=start_date, end_date=end_date)
        
        summary = ReportSummary(
            total_sessions=stats.overall_expected,
            expected_attendance=stats.overall_expected,
            present=stats.overall_present,
            late=stats.overall_late,
            absent=stats.overall_absent,
            attendance_percentage=stats.overall_percentage
        )
        
        sub_bd = []
        for s in stats.subjects:
            sub_bd.append(ReportSubjectData(
                subject_name=s.subject_name,
                expected=s.expected_sessions,
                present=s.present_sessions,
                late=s.late_sessions,
                absent=s.absent_sessions,
                percentage=s.attendance_percentage
            ))
            
        student = await db.scalar(select(Student).where(Student.id == student_id))
        if not student or not student.class_id:
            trend = []
        else:
            stmt_sess = select(AttendanceSession.id, func.date(AttendanceSession.started_at).label('d')).where(AttendanceSession.class_id == student.class_id)
            stmt_sess = apply_date_and_subject_filters(stmt_sess, start_date, end_date, subject_name)
            sessions = (await db.execute(stmt_sess)).all()
            
            daily_exp = {}
            sess_ids = []
            for s_id, d in sessions:
                d_str = str(d)
                daily_exp[d_str] = daily_exp.get(d_str, 0) + 1
                sess_ids.append(s_id)
                
            trend_map = {}
            if sess_ids:
                stmt_att = select(AttendanceRecord.status, func.date(AttendanceSession.started_at).label('d')).join(AttendanceSession).where(
                    AttendanceRecord.session_id.in_(sess_ids),
                    AttendanceRecord.student_id == student_id
                )
                records = (await db.execute(stmt_att)).all()
                for status, d in records:
                    d_str = str(d)
                    if d_str not in trend_map:
                        trend_map[d_str] = {"ON_TIME": 0, "LATE": 0}
                    trend_map[d_str][status] = trend_map[d_str].get(status, 0) + 1
                    
            trend = []
            for d, exp in daily_exp.items():
                atts = trend_map.get(d, {})
                pres = atts.get("ON_TIME", 0)
                lat = atts.get("LATE", 0)
                att = min(exp, pres + lat)
                trend.append(ReportTrendData(
                    date=d,
                    present=pres,
                    late=lat,
                    absent=max(0, exp - att),
                    attendance_percentage=round((att / exp * 100) if exp > 0 else 0.0, 2)
                ))
            trend.sort(key=lambda x: x.date)
            
        return StudentReportResponse(
            summary=summary,
            trend=trend,
            subject_breakdown=sub_bd,
            risk_status=stats.risk_status
        )

import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import desc, select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.attendance_record import AttendanceRecord
from app.models.attendance_session import AttendanceSession
from app.models.early_warning import EarlyWarningAlert
from app.models.fraud_log import FraudLog
from app.models.student import Student

from sqlalchemy import desc, select, func
from sqlalchemy.ext.asyncio import AsyncSession
import uuid
from datetime import datetime, timedelta, timezone

from app.models.attendance_record import AttendanceRecord
from app.models.attendance_session import AttendanceSession
from app.models.early_warning import EarlyWarningAlert
from app.models.fraud_log import FraudLog
from app.models.student import Student

class EarlyWarningService:
    @staticmethod
    async def run_daily_analysis(db: AsyncSession) -> None:
        now = datetime.now(timezone.utc)
        thirty_days_ago = now - timedelta(days=30)
        ninety_days_ago = now - timedelta(days=90)

        # Bulk fetch all students
        st_res = await db.execute(select(Student.id, Student.class_id).where(Student.is_active == True, Student.class_id != None))
        students = st_res.all()
        
        # Bulk Session Counts
        class_sess_counts = dict((await db.execute(select(AttendanceSession.class_id, func.count(AttendanceSession.id)).where(AttendanceSession.started_at <= now).group_by(AttendanceSession.class_id))).all())
        
        # Bulk Attendance Counts
        student_att_counts = dict((await db.execute(select(AttendanceRecord.student_id, func.count(AttendanceRecord.id)).group_by(AttendanceRecord.student_id))).all())
        
        # Bulk Fraud Counts (30 days)
        fraud_counts = dict((await db.execute(select(FraudLog.student_id, func.count(FraudLog.id)).where(FraudLog.logged_at >= thirty_days_ago).group_by(FraudLog.student_id))).all())
        
        # Bulk Baseline Sessions (90 -> 30)
        base_sess_counts = dict((await db.execute(select(AttendanceSession.class_id, func.count(AttendanceSession.id)).where(AttendanceSession.started_at >= ninety_days_ago, AttendanceSession.started_at < thirty_days_ago).group_by(AttendanceSession.class_id))).all())
        
        # Bulk Baseline Attendance
        base_att_counts = dict((await db.execute(select(AttendanceRecord.student_id, func.count(AttendanceRecord.id)).join(AttendanceSession, AttendanceRecord.session_id == AttendanceSession.id).where(AttendanceSession.started_at >= ninety_days_ago, AttendanceSession.started_at < thirty_days_ago).group_by(AttendanceRecord.student_id))).all())
        
        # Bulk Recent Sessions (30 -> now)
        rec_sess_counts = dict((await db.execute(select(AttendanceSession.class_id, func.count(AttendanceSession.id)).where(AttendanceSession.started_at >= thirty_days_ago, AttendanceSession.started_at <= now).group_by(AttendanceSession.class_id))).all())
        
        # Bulk Recent Attendance
        rec_att_counts = dict((await db.execute(select(AttendanceRecord.student_id, func.count(AttendanceRecord.id)).join(AttendanceSession, AttendanceRecord.session_id == AttendanceSession.id).where(AttendanceSession.started_at >= thirty_days_ago, AttendanceSession.started_at <= now).group_by(AttendanceRecord.student_id))).all())

        # Bulk Recent 5 Sessions per class
        all_recent = (await db.execute(select(AttendanceSession.class_id, AttendanceSession.id).where(AttendanceSession.started_at >= thirty_days_ago).order_by(AttendanceSession.class_id, desc(AttendanceSession.started_at)))).all()
        class_recent_sessions = {}
        for c_id, s_id in all_recent:
            if c_id not in class_recent_sessions:
                class_recent_sessions[c_id] = []
            if len(class_recent_sessions[c_id]) < 5:
                class_recent_sessions[c_id].append(s_id)
                
        recent_sess_ids = [s_id for s_list in class_recent_sessions.values() for s_id in s_list]
        student_recent_att = {}
        if recent_sess_ids:
            for st_id, s_id in (await db.execute(select(AttendanceRecord.student_id, AttendanceRecord.session_id).where(AttendanceRecord.session_id.in_(recent_sess_ids)))).all():
                if st_id not in student_recent_att:
                    student_recent_att[st_id] = set()
                student_recent_att[st_id].add(s_id)

        # Bulk fetch existing active alerts
        all_existing = (await db.execute(select(EarlyWarningAlert).where(EarlyWarningAlert.is_resolved == False))).scalars().all()
        existing_map = {(a.student_id, a.alert_type): a for a in all_existing}

        for st_id, class_id in students:
            # 1. DEFAULTER
            tot_sess = class_sess_counts.get(class_id, 0)
            if tot_sess > 0:
                att = student_att_counts.get(st_id, 0)
                pct = (att / tot_sess) * 100
                sev = "CRITICAL" if pct < 50 else "MEDIUM" if pct < 60 else "LOW" if pct < 75 else None
                if sev:
                    EarlyWarningService._process_alert(db, existing_map, st_id, "DEFAULTER", sev, {"attendance_percentage": round(pct, 2), "total_sessions": tot_sess})
                else:
                    EarlyWarningService._resolve_alert_in_memory(existing_map, st_id, "DEFAULTER")

            # 2. CONSECUTIVE_ABSENCE
            recent = class_recent_sessions.get(class_id, [])
            if len(recent) >= 3:
                att_recent = student_recent_att.get(st_id, set())
                cons_5 = len(recent) == 5 and len(att_recent) == 0
                most_recent_3 = recent[:3]
                cons_3 = len(most_recent_3) == 3 and not any(sid in att_recent for sid in most_recent_3)
                
                if cons_5:
                    EarlyWarningService._process_alert(db, existing_map, st_id, "CONSECUTIVE_ABSENCE", "CRITICAL", {"consecutive_missed": 5})
                elif cons_3:
                    EarlyWarningService._process_alert(db, existing_map, st_id, "CONSECUTIVE_ABSENCE", "MEDIUM", {"consecutive_missed": 3})
                else:
                    EarlyWarningService._resolve_alert_in_memory(existing_map, st_id, "CONSECUTIVE_ABSENCE")

            # 3. SHARP_DECLINE
            base_tot = base_sess_counts.get(class_id, 0)
            rec_tot = rec_sess_counts.get(class_id, 0)
            if base_tot > 0 and rec_tot > 0:
                base_pct = (base_att_counts.get(st_id, 0) / base_tot) * 100
                rec_pct = (rec_att_counts.get(st_id, 0) / rec_tot) * 100
                if (base_pct - rec_pct) >= 20.0:
                    EarlyWarningService._process_alert(db, existing_map, st_id, "SHARP_DECLINE", "HIGH", {"baseline_pct": round(base_pct, 2), "recent_pct": round(rec_pct, 2), "drop": round(base_pct - rec_pct, 2)})
                else:
                    EarlyWarningService._resolve_alert_in_memory(existing_map, st_id, "SHARP_DECLINE")

            # 4. CHRONIC_FRAUD
            f_count = fraud_counts.get(st_id, 0)
            if f_count >= 3:
                EarlyWarningService._process_alert(db, existing_map, st_id, "CHRONIC_FRAUD", "CRITICAL", {"fraud_count": f_count, "period": "30 days"})
            else:
                EarlyWarningService._resolve_alert_in_memory(existing_map, st_id, "CHRONIC_FRAUD")

        await db.commit()

    @staticmethod
    def _process_alert(db: AsyncSession, existing_map: dict, student_id: uuid.UUID, alert_type: str, severity: str, details: dict):
        key = (student_id, alert_type)
        if key in existing_map:
            alert = existing_map[key]
            if alert.severity != severity or alert.details != details:
                alert.severity = severity
                alert.details = details
        else:
            new_alert = EarlyWarningAlert(student_id=student_id, alert_type=alert_type, severity=severity, details=details)
            db.add(new_alert)
            existing_map[key] = new_alert

    @staticmethod
    def _resolve_alert_in_memory(existing_map: dict, student_id: uuid.UUID, alert_type: str):
        key = (student_id, alert_type)
        if key in existing_map:
            alert = existing_map[key]
            alert.is_resolved = True
            alert.resolved_at = datetime.now(timezone.utc)
            del existing_map[key]

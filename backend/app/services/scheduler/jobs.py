import asyncio
from datetime import datetime, timezone
import uuid

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.db.engine import async_session
from app.services.early_warning_service import EarlyWarningService
from app.services.attendance.fraud_service import FraudService
from app.services.notification_service import NotificationService
from app.models.fraud_log import FraudLog
from app.models.student import Student
from app.models.attendance_record import AttendanceRecord
from app.models.attendance_session import AttendanceSession
from app.core.logging import get_logger
from app.core.alerting import send_critical_alert

logger = get_logger("apas.scheduler.jobs")

async def daily_early_warning_job():
    """Runs daily at 6:00 AM"""
    logger.info("Starting Daily Early Warning Job")
    try:
        async with async_session() as db:
            await EarlyWarningService.run_daily_analysis(db)
            
            # The run_daily_analysis() creates EarlyWarningAlerts.
            # We should query alerts created/updated today and generate Notifications for Faculty
            # To avoid complexity, we can do this logic in run_daily_analysis, but we'll do it here
            from app.models.early_warning import EarlyWarningAlert
            today = datetime.now(timezone.utc).date()
            alerts = await db.execute(select(EarlyWarningAlert, Student).join(Student, EarlyWarningAlert.student_id == Student.id).where(EarlyWarningAlert.is_resolved == False))
            
            for alert, student in alerts.all():
                dedup_key = f"early_warning_{alert.id}"
                
                # We need to notify the Faculty of the subject!
                # Actually, the simplest approach is generating an institutional alert for Admin
                # Or for the Faculty. For simplicity, we just generate an Admin alert.
                
                # Fetch first admin to notify
                from app.models.admin import Admin
                admin = await db.scalar(select(Admin.id).limit(1))
                if admin:
                    await NotificationService.create_notification(
                        db=db,
                        user_id=admin,
                        title=f"Early Warning: {alert.alert_type}",
                        message=f"Student {student.full_name} ({student.prn}) has an active early warning of severity {alert.severity}.",
                        notification_type="EARLY_WARNING",
                        severity=alert.severity,
                        deduplication_key=dedup_key
                    )
            
            await db.commit()
    except Exception as e:
        logger.error(f"Error in daily_early_warning_job: {e}")
        await send_critical_alert(f"daily_early_warning_job failed: {e}")

async def hourly_fraud_digest_job():
    """Runs every hour to generate Fraud Alerts"""
    logger.info("Starting Hourly Fraud Digest Job")
    try:
        async with async_session() as db:
            # Check for students with >= 2 fraud attempts in the last 24 hours
            from datetime import timedelta
            yesterday = datetime.now(timezone.utc) - timedelta(days=1)
            
            fraud_counts = await db.execute(
                select(FraudLog.student_id, func.count(FraudLog.id))
                .where(FraudLog.logged_at >= yesterday)
                .group_by(FraudLog.student_id)
                .having(func.count(FraudLog.id) >= 2)
            )
            
            from app.models.admin import Admin
            admin = await db.scalar(select(Admin.id).limit(1))
            
            for student_id, count in fraud_counts.all():
                student = await db.scalar(select(Student).where(Student.id == student_id))
                if admin and student:
                    dedup_key = f"fraud_digest_{student_id}"
                    await NotificationService.create_notification(
                        db=db,
                        user_id=admin,
                        title="Repeated Fraud Detected",
                        message=f"Student {student.full_name} has {count} fraud attempts in the last 24 hours.",
                        notification_type="FRAUD_ALERT",
                        severity="CRITICAL",
                        deduplication_key=dedup_key
                    )
            await db.commit()
    except Exception as e:
        logger.error(f"Error in hourly_fraud_digest_job: {e}")
        await send_critical_alert(f"hourly_fraud_digest_job failed: {e}")

async def daily_attendance_threshold_job():
    """Runs daily to check for students below 75% attendance"""
    logger.info("Starting Daily Attendance Threshold Job")
    try:
        async with async_session() as db:
            # Using get_student_analytics is heavy, so we'll do a simple check
            students = await db.execute(select(Student).where(Student.is_active == True))
            from app.models.admin import Admin
            admin = await db.scalar(select(Admin.id).limit(1))
            
            if not admin:
                return

            for student in students.scalars().all():
                # Get total sessions for class
                total_sess = await db.scalar(select(func.count(AttendanceSession.id)).where(AttendanceSession.class_id == student.class_id)) or 0
                if total_sess < 5: # Need at least 5 sessions to trigger
                    continue
                    
                # Get total attended
                attended = await db.scalar(select(func.count(AttendanceRecord.id)).where(AttendanceRecord.student_id == student.id)) or 0
                pct = (attended / total_sess) * 100
                
                if pct < 75.0:
                    dedup_key = f"att_threshold_{student.id}"
                    severity = "WARNING" if pct >= 50.0 else "CRITICAL"
                    await NotificationService.create_notification(
                        db=db,
                        user_id=admin,
                        title="Low Attendance Alert",
                        message=f"Student {student.full_name} is below threshold with {pct:.1f}% attendance.",
                        notification_type="EARLY_WARNING",
                        severity=severity,
                        deduplication_key=dedup_key
                    )
            
            await db.commit()
    except Exception as e:
        logger.error(f"Error in daily_attendance_threshold_job: {e}")
        await send_critical_alert(f"daily_attendance_threshold_job failed: {e}")

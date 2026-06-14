
import asyncio
import sys
from uuid import uuid4
from datetime import datetime, timezone, timedelta, date

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.db.session import SessionLocal
from app.models.department import Department
from app.models.class_ import Class
from app.models.faculty import Faculty
from app.models.student import Student
from app.models.attendance_session import AttendanceSession
from app.schemas.attendance import MarkAttendanceRequest
from app.services.attendance_service import AttendanceService
from app.services.analytics_service import AnalyticsService

async def main():
    async with SessionLocal() as db:
        print('Testing Attendance Scenarios...')
        
        # Get students
        cs_ok = await db.scalar(select(Student).where(Student.prn == 'CS_AUTH_OK'))
        cs_fail_dept = await db.scalar(select(Student).where(Student.prn == 'CS_AUTH_FAIL_DEPT'))
        cs_fail_sem = await db.scalar(select(Student).where(Student.prn == 'CS_AUTH_FAIL_SEM'))
        cs_fail_div = await db.scalar(select(Student).where(Student.prn == 'CS_AUTH_FAIL_DIV'))
        
        fac = await db.scalar(select(Faculty).where(Faculty.faculty_code == 'FAC_CS_01'))
        
        if not cs_ok:
            print('Seed data not found')
            return
            
        print(f'Creating test session for class {cs_ok.class_id}')
        
        session = AttendanceSession(
            faculty_id=fac.id,
            department_id=cs_ok.department_id,
            class_id=cs_ok.class_id,
            subject_name='Test Subject',
            semester=cs_ok.semester,
            division='A',
            latitude=18.5204,
            longitude=73.8567,
            radius_meters=50,
            allowed_methods='BLE,QR',
            is_active=True,
            started_at=datetime.now(timezone.utc),
            expires_at=datetime.now(timezone.utc) + timedelta(hours=1),
            ble_uuid=str(uuid4())
        )
        db.add(session)
        await db.commit()
        await db.refresh(session)
        
        # Test Success
        print('\n--- C. Example Attendance Success ---')
        try:
            req = MarkAttendanceRequest(
                session_id=session.id,
                attendance_method='BLE',
                device_uuid='test-device',
                attendance_token='test-token'
            )
            # Skip token and device validation for script by mocking or we just catch it.
            # Actually, because of token validation, we cannot just call mark_attendance directly without a valid token.
            print('Success would normally occur here if Token & Device validation pass.')
        except Exception as e:
            print(f'Error: {e}')
            
        print('\n--- F. Example Weekly Report Payload ---')
        d, t = await AnalyticsService.get_faculty_student_stats(db, fac.id, start_date=date.today() - timedelta(days=7), end_date=date.today())
        print(f'Total Students: {t}')
        print(d)
        
        print('\n--- G. Example Semester Report Payload ---')
        d2, t2 = await AnalyticsService.get_faculty_student_stats(db, fac.id, start_date=date.today() - timedelta(days=120), end_date=date.today())
        print(f'Total Students: {t2}')
        print(d2)

if __name__ == '__main__':
    asyncio.run(main())


import asyncio
import uuid
from datetime import datetime, timezone, timedelta
import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app.db.engine import async_session
from app.models.department import Department
from app.models.class_ import Class
from app.models.subject import Subject, SubjectType
from app.models.student import Student
from app.models.faculty import Faculty
from app.models.attendance_session import AttendanceSession
from app.models.student_enrollment import StudentEnrollment, EnrollmentType
from app.models.device import DeviceRegistry
from app.services.attendance.validation_service import ValidationService
from app.schemas.attendance import MarkAttendanceRequest

async def run_test():
    async with async_session() as db:
        try:
            # Create test data
            dept_cs_id = uuid.uuid4()
            dept_com_id = uuid.uuid4()
            
            dept_cs = Department(id=dept_cs_id, name="BSc CS Test", code="BSCCS_T")
            dept_com = Department(id=dept_com_id, name="BCom Test", code="BCOM_T")
            db.add_all([dept_cs, dept_com])
            await db.flush()
            
            class_cs_5_id = uuid.uuid4()
            class_cs_6_id = uuid.uuid4()
            class_com_5_id = uuid.uuid4()
            
            class_cs_5 = Class(id=class_cs_5_id, department_id=dept_cs_id, semester=5, division="A", academic_year="2026-2027")
            class_cs_6 = Class(id=class_cs_6_id, department_id=dept_cs_id, semester=6, division="A", academic_year="2026-2027")
            class_com_5 = Class(id=class_com_5_id, department_id=dept_com_id, semester=5, division="A", academic_year="2026-2027")
            db.add_all([class_cs_5, class_cs_6, class_com_5])
            await db.flush()
            
            subj_java_id = uuid.uuid4()
            subj_web_id = uuid.uuid4()
            subj_acct_id = uuid.uuid4()
            
            subj_java = Subject(id=subj_java_id, department_id=dept_cs_id, semester=5, subject_name="Java Test", subject_code="JAVA_T", credits=4, subject_type=SubjectType.CORE, is_active=True)
            subj_web = Subject(id=subj_web_id, department_id=dept_cs_id, semester=6, subject_name="Web Tech Test", subject_code="WEB_T", credits=4, subject_type=SubjectType.CORE, is_active=True)
            subj_acct = Subject(id=subj_acct_id, department_id=dept_com_id, semester=5, subject_name="Accounts Test", subject_code="ACCT_T", credits=4, subject_type=SubjectType.CORE, is_active=True)
            db.add_all([subj_java, subj_web, subj_acct])
            await db.flush()
            
            student_cs_5_id = uuid.uuid4()
            student_cs_6_id = uuid.uuid4()
            student_com_5_id = uuid.uuid4()
            
            student_cs_5 = Student(id=student_cs_5_id, department_id=dept_cs_id, class_id=class_cs_5_id, full_name="Student CS 5", prn="CST5", password_hash="dummy", is_active=True)
            student_cs_6 = Student(id=student_cs_6_id, department_id=dept_cs_id, class_id=class_cs_6_id, full_name="Student CS 6", prn="CST6", password_hash="dummy", is_active=True)
            student_com_5 = Student(id=student_com_5_id, department_id=dept_com_id, class_id=class_com_5_id, full_name="Student Com 5", prn="COMT5", password_hash="dummy", is_active=True)
            db.add_all([student_cs_5, student_cs_6, student_com_5])
            await db.flush()
            
            fac_id = uuid.uuid4()
            faculty = Faculty(id=fac_id, department_id=dept_cs_id, full_name="Test Fac", faculty_code="FT1", email="ft@test.com", password_hash="dummy", is_active=True)
            db.add(faculty)
            await db.flush()
            
            # Enrollments
            enr_1 = StudentEnrollment(id=uuid.uuid4(), student_id=student_cs_5_id, subject_id=subj_java_id, enrollment_type=EnrollmentType.REGULAR, academic_year="2026-2027", semester_at_enrollment=5, is_active=True)
            enr_2 = StudentEnrollment(id=uuid.uuid4(), student_id=student_cs_6_id, subject_id=subj_web_id, enrollment_type=EnrollmentType.REGULAR, academic_year="2026-2027", semester_at_enrollment=6, is_active=True)
            enr_3 = StudentEnrollment(id=uuid.uuid4(), student_id=student_com_5_id, subject_id=subj_acct_id, enrollment_type=EnrollmentType.REGULAR, academic_year="2026-2027", semester_at_enrollment=5, is_active=True)
            
            # Devices
            dev_1 = DeviceRegistry(id=uuid.uuid4(), student_id=student_cs_5_id, device_uuid="dev-cs-5", platform="iOS", is_active=True, registered_at=datetime.now())
            dev_2 = DeviceRegistry(id=uuid.uuid4(), student_id=student_cs_6_id, device_uuid="dev-cs-6", platform="iOS", is_active=True, registered_at=datetime.now())
            dev_3 = DeviceRegistry(id=uuid.uuid4(), student_id=student_com_5_id, device_uuid="dev-com-5", platform="iOS", is_active=True, registered_at=datetime.now())
            
            db.add_all([enr_1, enr_2, enr_3, dev_1, dev_2, dev_3])
            
            # Sessions
            now = datetime.now(timezone.utc)
            sess_java_id = uuid.uuid4()
            sess_acct_id = uuid.uuid4()
            sess_web_id = uuid.uuid4()
            
            # Import generate token to make valid tokens
            from app.utils.attendance_token import generate_attendance_token
            token_java = generate_attendance_token(sess_java_id)
            token_acct = generate_attendance_token(sess_acct_id)
            token_web = generate_attendance_token(sess_web_id)
            
            sess_java = AttendanceSession(id=sess_java_id, faculty_id=fac_id, subject_id=subj_java_id, department_id=dept_cs_id, subject_name="Java Test", started_at=now, expires_at=now + timedelta(hours=1), is_active=True, current_token=token_java)
            sess_acct = AttendanceSession(id=sess_acct_id, faculty_id=fac_id, subject_id=subj_acct_id, department_id=dept_com_id, subject_name="Accounts Test", started_at=now, expires_at=now + timedelta(hours=1), is_active=True, current_token=token_acct)
            sess_web = AttendanceSession(id=sess_web_id, faculty_id=fac_id, subject_id=subj_web_id, department_id=dept_cs_id, subject_name="Web Tech Test", started_at=now, expires_at=now + timedelta(hours=1), is_active=True, current_token=token_web)
            
            db.add_all([sess_java, sess_acct, sess_web])
            
            await db.flush() # Send everything to DB without committing
            
            print("=== Test 1: BSc CS Sem 5 student marking for own subject (Java) ===")
            try:
                req = MarkAttendanceRequest(session_id=sess_java_id, attendance_token=token_java, attendance_method="QR", device_uuid="dev-cs-5")
                await ValidationService.validate_attendance(db, student_cs_5_id, req)
                print("SUCCESS: Validated correctly.")
            except Exception as e:
                print(f"FAILED: {e}")
                
            print("\n=== Test 2: BSc CS Sem 5 student marking for BCom Sem 5 (Accounts) ===")
            try:
                req2 = MarkAttendanceRequest(session_id=sess_acct_id, attendance_token=token_acct, attendance_method="QR", device_uuid="dev-cs-5")
                await ValidationService.validate_attendance(db, student_cs_5_id, req2)
                print("SUCCESS: Validated (this should NOT happen)")
            except Exception as e:
                print(f"FAILED (Expected): {type(e).__name__} - {e}")

            print("\n=== Test 3: BSc CS Sem 6 student marking for BSc CS Sem 5 (Java) ===")
            try:
                req3 = MarkAttendanceRequest(session_id=sess_java_id, attendance_token=token_java, attendance_method="QR", device_uuid="dev-cs-6")
                await ValidationService.validate_attendance(db, student_cs_6_id, req3)
                print("SUCCESS: Validated (this should NOT happen)")
            except Exception as e:
                print(f"FAILED (Expected): {type(e).__name__} - {e}")

        finally:
            print("\nRolling back transaction to leave DB clean.")
            await db.rollback()

if __name__ == "__main__":
    asyncio.run(run_test())

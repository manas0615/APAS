import asyncio
import os
import sys
from uuid import uuid4
from datetime import datetime, timezone

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy.ext.asyncio import AsyncSession
from app.db.engine import async_session as SessionLocal
from app.models.admin import Admin
from app.models.faculty import Faculty
from app.models.student import Student
from app.models.department import Department
from app.models.class_ import Class
from app.models.subject import Subject
from app.models.student_enrollment import StudentEnrollment
from app.core.security import hash_password

async def seed_staging():
    print("Starting staging seed process...")
    
    admin_pass = os.environ.get("STAGING_ADMIN_PASSWORD", "Admin@Staging2026")
    faculty_pass = os.environ.get("STAGING_FACULTY_PASSWORD", "Faculty@Staging2026")
    student_pass = os.environ.get("STAGING_STUDENT_PASSWORD", "Student@Staging2026")
    
    async with SessionLocal() as db:
        # Create Department
        dept_id = uuid4()
        dept = Department(id=dept_id, name="Computer Science", code="CS")
        db.add(dept)
        await db.flush()
        
        # Create Class
        class_id = uuid4()
        cls = Class(id=class_id, department_id=dept_id, semester=5, division="A", academic_year="2026-27")
        db.add(cls)
        await db.flush()
        
        # Create 1 Admin
        admin_id = uuid4()
        admin = Admin(
            id=admin_id,
            username="staging_admin",
            password_hash=hash_password(admin_pass),
            is_active=True,
            is_superadmin=True
        )
        db.add(admin)
        
        # Create 2 Faculty
        faculties = []
        for i in range(1, 3):
            fac = Faculty(
                id=uuid4(),
                faculty_code=f"FAC_STAGING_{i}",
                full_name=f"Staging Faculty {i}",
                department_id=dept_id,
                email=f"faculty{i}@staging.apas",
                password_hash=hash_password(faculty_pass),
                is_active=True
            )
            faculties.append(fac)
        db.add_all(faculties)
        
        # Create 10 Students
        students = []
        for i in range(1, 11):
            stu = Student(
                id=uuid4(),
                prn=f"PRN_STG_26_{i:03d}",
                full_name=f"Staging Student {i}",
                department_id=dept_id,
                class_id=class_id,
                legacy_semester=5,
                email=f"student{i}@staging.apas",
                password_hash=hash_password(student_pass),
                is_active=True
            )
            students.append(stu)
        db.add_all(students)
        
        await db.flush()
        
        # Create Sample Subjects
        subjects = []
        for i, sub_name in enumerate(["Advanced Java", "Cloud Computing", "Machine Learning", "Software Engineering"]):
            sub = Subject(
                id=uuid4(),
                department_id=dept_id,
                subject_code=f"CS50{i+1}",
                subject_name=sub_name,
                semester=5,
                credits=4,
                subject_type="CORE",
                is_active=True
            )
            subjects.append(sub)
        db.add_all(subjects)
        
        await db.flush()
        
        # Create Sample Enrollments
        enrollments = []
        for stu in students:
            for sub in subjects:
                # Give students 1, 2, 3 all subjects, the rest get a subset just for variety
                if int(stu.prn.split('_')[-1]) <= 3 or sub.subject_name != "Machine Learning":
                    enr = StudentEnrollment(
                        id=uuid4(),
                        student_id=stu.id,
                        subject_id=sub.id,
                        enrollment_type="REGULAR",
                        academic_year="2026-27",
                        semester_at_enrollment=5,
                        is_active=True,
                        assigned_by=admin_id,
                        assigned_at=datetime.now(timezone.utc)
                    )
                    enrollments.append(enr)
        
        db.add_all(enrollments)
        await db.commit()
        
        print("Seed completed successfully!")
        print("-" * 30)
        print("STAGING CREDENTIALS GENERATED")
        print(f"Admin: staging_admin / {admin_pass}")
        print(f"Faculty 1: FAC_STAGING_1 / {faculty_pass}")
        print(f"Student 1: PRN_STG_26_001 / {student_pass}")
        print("-" * 30)

if __name__ == "__main__":
    asyncio.run(seed_staging())

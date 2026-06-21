import asyncio
import time
import sys
import os
from uuid import uuid4

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.engine import async_session as SessionLocal
from app.models.student import Student
from app.models.subject import Subject
from app.models.class_ import Class
from app.models.department import Department
from app.services.admin_service import AdminService

class DummyData:
    def __init__(self, student_ids, subject_ids, enrollment_type, academic_year, semester_at_enrollment):
        self.student_ids = student_ids
        self.subject_ids = subject_ids
        self.enrollment_type = enrollment_type
        self.academic_year = academic_year
        self.semester_at_enrollment = semester_at_enrollment

async def setup_test_data(db: AsyncSession, num_students: int, num_subjects: int):
    uid = str(uuid4())[:6]
    dept = Department(id=uuid4(), name=f"Load Dept {uid}", code=f"LD{uid}")
    db.add(dept)
    await db.flush()
    
    cls = Class(id=uuid4(), department_id=dept.id, semester=1, division=f"A{uid}", academic_year="2026-27")
    db.add(cls)
    await db.flush()
    
    students = []
    for i in range(num_students):
        s = Student(
            id=uuid4(), 
            prn=f"PRN{uid}_{i}", 
            full_name=f"Load Student {i}", 
            department_id=dept.id, 
            class_id=cls.id, 
            is_active=True, 
            legacy_semester=1, 
            password_hash="dummy", 
            email=f"load{uid}_{i}@test.com"
        )
        students.append(s)
    db.add_all(students)
    await db.flush()
    
    subjects = []
    for i in range(num_subjects):
        sub = Subject(
            id=uuid4(), 
            department_id=dept.id, 
            subject_code=f"SUB{uid}_{i}", 
            subject_name=f"Load Subject {i}", 
            semester=1, 
            credits=4, 
            subject_type="CORE", 
            is_active=True
        )
        subjects.append(sub)
    db.add_all(subjects)
    await db.flush()
    
    return [s.id for s in students], [s.id for s in subjects]

async def run_scenario(scenario_name, num_students, num_subjects):
    async with SessionLocal() as db:
        print(f"\nSetting up data for {scenario_name}...")
        student_ids, subject_ids = await setup_test_data(db, num_students, num_subjects)
        await db.commit()
        
        data = DummyData(
            student_ids=student_ids,
            subject_ids=subject_ids,
            enrollment_type="REGULAR",
            academic_year="2026-27",
            semester_at_enrollment=1
        )
        admin_id = uuid4()
        
        print(f"Executing {scenario_name} (INSERT)...")
        start_time = time.time()
        
        inserted_count = await AdminService.bulk_assign_enrollments(db, data, admin_id)
        await db.commit()
        
        insert_time = time.time() - start_time
        avg_insert_time = insert_time / inserted_count if inserted_count > 0 else 0
        
        print(f"Executing {scenario_name} (UPDATE/ON CONFLICT)...")
        # Change enrollment type to trigger updates
        data.enrollment_type = "ELECTIVE"
        start_time = time.time()
        
        updated_count = await AdminService.bulk_assign_enrollments(db, data, admin_id)
        await db.commit()
        
        update_time = time.time() - start_time
        avg_update_time = update_time / updated_count if updated_count > 0 else 0
        
        print(f"--- {scenario_name} Results ---")
        print(f"Total Operations: {inserted_count}")
        print(f"Total Insert Execution Time: {insert_time:.4f} seconds")
        print(f"Average Insert Time Per Enrollment: {avg_insert_time:.6f} seconds")
        print(f"Total Update Execution Time: {update_time:.4f} seconds")
        print(f"Average Update Time Per Enrollment: {avg_update_time:.6f} seconds")
        
        return {
            "name": scenario_name,
            "students": num_students,
            "subjects": num_subjects,
            "operations": inserted_count,
            "insert_time": insert_time,
            "avg_insert": avg_insert_time,
            "update_time": update_time,
            "avg_update": avg_update_time
        }

async def main():
    print("Starting Bulk Enrollment Load Test")
    
    # Scenario A
    res_a = await run_scenario("Scenario A", 100, 8)
    
    # Scenario B
    res_b = await run_scenario("Scenario B", 500, 8)
    
if __name__ == "__main__":
    asyncio.run(main())

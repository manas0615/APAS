import asyncio
from uuid import UUID
from app.db.engine import async_session
from sqlalchemy import select
from app.services.class_service import ClassService
from app.services.admin_service import AdminService
from app.schemas.metadata import ClassCreate
from app.schemas.admin import CreateStudentRequest, RolloverRequest, BulkPromoteRequest
from app.models.department import Department
from app.models.student import Student
from app.models.class_ import Class

async def verify():
    async with async_session() as db:
        print("Starting Verification...")
        # 1. Create a class with long division name
        dept = await db.scalar(select(Department).limit(1))
        
        class_req = ClassCreate(
            department_id=dept.id,
            semester=1,
            division="Executive Batch Morning",
            academic_year="2024-2025"
        )
        new_class = await ClassService.create_class(db, class_req)
        print(f"Created Class: {new_class.id} with division: {new_class.division}")

        # 2. Add a student to this class
        prn = "VERIFY_1"
        existing = await db.scalar(select(Student).where(Student.prn == prn))
        if not existing:
            stu_req = CreateStudentRequest(
                prn=prn,
                full_name="Verify Student",
                password="Password123",
                department_id=dept.id,
                class_id=new_class.id
            )
            student = await AdminService.create_student(db, stu_req)
        else:
            student = existing
            student.class_id = new_class.id
            await db.commit()
            
        print(f"Added student {student.prn} to class {student.class_id}")

        # 3. Rollover to 2025-2026 (Preview)
        roll_req_preview = RolloverRequest(
            source_academic_year="2024-2025",
            target_academic_year="2025-2026",
            preview=True
        )
        res_preview = await ClassService.rollover_academic_year(db, roll_req_preview)
        print(f"Rollover Preview: {res_preview.classes_to_create} to create")

        # 4. Rollover (Actual)
        roll_req = RolloverRequest(
            source_academic_year="2024-2025",
            target_academic_year="2025-2026",
            preview=False
        )
        res = await ClassService.rollover_academic_year(db, roll_req)
        print(f"Rollover Actual: {res.classes_to_create} created")

        # Get target class
        target_class = await db.scalar(
            select(Class).where(
                Class.department_id == dept.id,
                Class.semester == 1,
                Class.division == "Executive Batch Morning",
                Class.academic_year == "2025-2026"
            )
        )
        
        # We need to promote to Semester 2, let's create a Sem 2 target class first
        sem2_class_req = ClassCreate(
            department_id=dept.id,
            semester=2,
            division="Executive Batch Morning",
            academic_year="2025-2026"
        )
        target_class_sem2 = await ClassService.create_class(db, sem2_class_req)

        # 5. Bulk Promotion Dry Run
        promote_req_dry = BulkPromoteRequest(
            source_class_id=new_class.id,
            target_class_id=target_class_sem2.id,
            student_ids=[student.id],
            dry_run=True
        )
        res_dry = await ClassService.promote_students(db, promote_req_dry)
        print(f"Promotion Dry Run: Eligible: {res_dry.eligible_count}, Message: {res_dry.message}")

        # 6. Bulk Promotion Actual
        promote_req = BulkPromoteRequest(
            source_class_id=new_class.id,
            target_class_id=target_class_sem2.id,
            student_ids=[student.id],
            dry_run=False
        )
        res_actual = await ClassService.promote_students(db, promote_req)
        print(f"Promotion Actual: Eligible: {res_actual.eligible_count}, Message: {res_actual.message}")

        # Clean up
        await db.execute(select(Student).where(Student.prn == prn))
        await db.delete(student)
        await db.delete(target_class_sem2)
        if target_class:
            await db.delete(target_class)
        await db.delete(new_class)
        await db.commit()
        print("Cleanup successful")

if __name__ == "__main__":
    asyncio.run(verify())

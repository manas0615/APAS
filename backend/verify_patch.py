import asyncio
from uuid import UUID
from app.db.engine import async_session
from app.services.admin_service import AdminService
from app.schemas.admin import UpdateFacultyRequest, CreateFacultyRequest
from sqlalchemy import select
from app.models.department import Department
from app.models.faculty import Faculty

async def verify():
    async with async_session() as db:
        print("Starting Backend Patch Verification...")
        
        dept = await db.scalar(select(Department).limit(1))
        
        # 1. Student Filtering test
        students, count = await AdminService.list_students(db, department_id=dept.id, search="test_not_exist_9999")
        print(f"Student filter by search returned: {count} results")

        # 2. Create Faculty
        fac_code = "PATCH_TEST_FACULTY"
        existing = await db.scalar(select(Faculty).where(Faculty.faculty_code == fac_code))
        if not existing:
            fac_req = CreateFacultyRequest(
                faculty_code=fac_code,
                full_name="Patch Test Faculty",
                password="Password123",
                department_id=dept.id,
                email="patchtest@faculty.com"
            )
            faculty = await AdminService.create_faculty(db, fac_req)
        else:
            faculty = existing
            
        print(f"Created/Found Faculty: {faculty.id}")

        # 3. Faculty Update
        update_req = UpdateFacultyRequest(
            full_name="Updated Faculty Name",
            is_active=False
        )
        updated = await AdminService.update_faculty(db, faculty.id, update_req)
        print(f"Updated Faculty: {updated.full_name}, active: {updated.is_active}")

        # 4. Faculty Search
        faculties, f_count = await AdminService.list_faculty(db, search="Updated Faculty")
        print(f"Faculty search returned: {f_count} results")

        # Cleanup
        await db.delete(await db.scalar(select(Faculty).where(Faculty.id == faculty.id)))
        await db.commit()
        print("Cleanup successful")

if __name__ == "__main__":
    asyncio.run(verify())

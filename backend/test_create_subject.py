import asyncio
from app.db.engine import async_session_maker
from app.services.subject_service import SubjectService
from app.schemas.subject import SubjectCreate
import uuid

async def main():
    async with async_session_maker() as db:
        try:
            # Get a department ID
            from app.models.department import Department
            from sqlalchemy import select
            result = await db.execute(select(Department).limit(1))
            dept = result.scalar_one_or_none()
            if not dept:
                print("No department found")
                return
            
            data = SubjectCreate(
                subject_code="TEST101",
                subject_name="Test Subject",
                department_id=dept.id,
                semester=1,
                credits=3
            )
            subject = await SubjectService.create_subject(db, data)
            print("Successfully created subject:", subject.id)
        except Exception as e:
            print("ERROR:", str(e))

if __name__ == "__main__":
    asyncio.run(main())

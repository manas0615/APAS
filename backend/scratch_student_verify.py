import asyncio
from sqlalchemy import select
from app.db.engine import async_session
from app.models.student import Student
from app.models.class_ import Class

async def main():
    async with async_session() as session:
        # Get total students
        result = await session.execute(select(Student))
        students = result.scalars().all()
        total_students = len(students)
        
        # Get inconsistencies
        query = (
            select(Student, Class)
            .join(Class, Student.class_id == Class.id)
            .where(Student.semester != Class.semester)
        )
        result = await session.execute(query)
        inconsistencies = result.all()
        
        print("=== VERIFICATION REPORT ===")
        print(f"Total Students: {total_students}")
        print(f"Total Inconsistencies (Student.semester != Class.semester): {len(inconsistencies)}")
        for student, cls in inconsistencies:
            print(f"- PRN: {student.prn} | Student.sem: {student.semester} | Class.sem: {cls.semester} | Class ID: {cls.id}")
            
if __name__ == "__main__":
    asyncio.run(main())

import asyncio
import logging
from uuid import uuid4
from passlib.context import CryptContext
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.db.engine import async_session, engine
from app.models.department import Department
from app.models.class_ import Class
from app.models.faculty import Faculty
from app.models.student import Student

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("seed_academic_structure")

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

async def run_seeder():
    async with async_session() as db:
        try:
            logger.info("Starting Academic Structure Bootstrap Seeder...")
            
            # 1. Departments
            dept_data = [
                {"name": "BSc (Computer Science)", "code": "BSCCS"},
                {"name": "BBA (CA)", "code": "BBACA"},
                {"name": "BCom", "code": "BCOM"},
                {"name": "BCA", "code": "BCA"},
            ]
            
            departments = []
            for d in dept_data:
                # Check if exists
                existing = (await db.execute(select(Department).where(Department.code == d["code"]))).scalar_one_or_none()
                if not existing:
                    new_dept = Department(name=d["name"], code=d["code"])
                    db.add(new_dept)
                    departments.append(new_dept)
                else:
                    departments.append(existing)
            
            await db.flush()
            logger.info(f"Seeded 4 Departments.")

            # 2. Classes
            # FY (Sem 1, 2), SY (Sem 3, 4), TY (Sem 5, 6)
            years_sems = {
                "FY": [1, 2],
                "SY": [3, 4],
                "TY": [5, 6]
            }
            divisions = ["None", "A", "B"]
            
            classes = []
            for dept in departments:
                for year, sems in years_sems.items():
                    for sem in sems:
                        for div in divisions:
                            existing_class = (await db.execute(
                                select(Class).where(
                                    Class.department_id == dept.id,
                                    Class.academic_year == year,
                                    Class.semester == sem,
                                    Class.division == div
                                )
                            )).scalar_one_or_none()
                            
                            if not existing_class:
                                new_class = Class(
                                    department_id=dept.id,
                                    academic_year=year,
                                    semester=sem,
                                    division=div
                                )
                                db.add(new_class)
                                classes.append(new_class)
                            else:
                                classes.append(existing_class)
            
            await db.flush()
            logger.info(f"Seeded 72 Classes/Divisions.")

            # 3. Faculty DS01 - DS10
            faculty_list = []
            for i in range(1, 11):
                f_id = f"DS{i:02d}"
                existing_f = (await db.execute(select(Faculty).where(Faculty.faculty_code == f_id))).scalar_one_or_none()
                if not existing_f:
                    # Assign to random department or round robin
                    dept = departments[i % len(departments)]
                    new_f = Faculty(
                        faculty_code=f_id,
                        full_name=f"Faculty {i}",
                        email=f"{f_id.lower()}@institute.edu",
                        department_id=dept.id,
                        password_hash=get_password_hash("Faculty123"),
                        is_active=True
                    )
                    db.add(new_f)
                    faculty_list.append(new_f)
            
            await db.flush()
            logger.info(f"Seeded 10 Faculty members.")

            # 4. Students CS01 - CS50
            for i in range(1, 51):
                s_id = f"CS{i:02d}"
                existing_s = (await db.execute(select(Student).where(Student.prn == s_id))).scalar_one_or_none()
                if not existing_s:
                    # Distribute across classes evenly
                    target_class = classes[i % len(classes)]
                    
                    new_s = Student(
                        prn=s_id,
                        full_name=f"Student {i}",
                        email=f"{s_id.lower()}@student.edu",
                        department_id=target_class.department_id,
                        class_id=target_class.id,
                        semester=target_class.semester,
                        phone_number=f"9999999{i:03d}",
                        password_hash=get_password_hash("Student123"),
                        is_active=True
                    )
                    db.add(new_s)
                    
            await db.commit()
            logger.info("Seeded 50 Students.")
            logger.info("Academic Structure Bootstrap complete.")

        except Exception as e:
            await db.rollback()
            logger.error(f"Seeding failed: {e}")
            raise e

if __name__ == "__main__":
    asyncio.run(run_seeder())

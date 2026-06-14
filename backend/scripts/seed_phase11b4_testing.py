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
logger = logging.getLogger("seed_phase11b4_testing")

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

async def get_or_create_dept(db: AsyncSession, name: str, code: str) -> Department:
    existing = (await db.execute(select(Department).where(Department.code == code))).scalar_one_or_none()
    if not existing:
        new_dept = Department(name=name, code=code)
        db.add(new_dept)
        await db.flush()
        return new_dept
    return existing

async def get_or_create_class(db: AsyncSession, dept_id: str, year: str, semester: int, division: str) -> Class:
    existing_class = (await db.execute(
        select(Class).where(
            Class.department_id == dept_id,
            Class.academic_year == year,
            Class.semester == semester,
            Class.division == division
        )
    )).scalar_one_or_none()
    
    if not existing_class:
        new_class = Class(
            department_id=dept_id,
            academic_year=year,
            semester=semester,
            division=division
        )
        db.add(new_class)
        await db.flush()
        return new_class
    return existing_class

async def create_faculty(db: AsyncSession, f_id: str, dept_id: str) -> Faculty:
    existing_f = (await db.execute(select(Faculty).where(Faculty.faculty_code == f_id))).scalar_one_or_none()
    if not existing_f:
        new_f = Faculty(
            faculty_code=f_id,
            full_name=f"Faculty {f_id}",
            email=f"{f_id.lower()}@institute.edu",
            department_id=dept_id,
            password_hash=get_password_hash("Faculty123"),
            is_active=True
        )
        db.add(new_f)
        await db.flush()
        return new_f
    return existing_f

async def create_student(db: AsyncSession, s_id: str, dept_id: str, class_id: str, semester: int) -> Student:
    existing_s = (await db.execute(select(Student).where(Student.prn == s_id))).scalar_one_or_none()
    if not existing_s:
        new_s = Student(
            prn=s_id,
            full_name=f"Student {s_id}",
            email=f"{s_id.lower()}@student.edu",
            department_id=dept_id,
            class_id=class_id,
            semester=semester,
            password_hash=get_password_hash("Student123"),
            is_active=True
        )
        db.add(new_s)
        await db.flush()
        return new_s
    return existing_s

async def run_seeder():
    async with async_session() as db:
        try:
            logger.info("Starting Phase 11B.4 Authorization Seeder...")
            
            dept_cs = await get_or_create_dept(db, "BSc (Computer Science)", "BSCCS")
            dept_bba = await get_or_create_dept(db, "BBA (CA)", "BBACA")
            logger.info("Departments ensured.")
            
            cls_cs_6_a = await get_or_create_class(db, dept_cs.id, "TY", 6, "A")
            cls_cs_5_a = await get_or_create_class(db, dept_cs.id, "TY", 5, "A")
            cls_bba_6_a = await get_or_create_class(db, dept_bba.id, "TY", 6, "A")
            cls_cs_6_b = await get_or_create_class(db, dept_cs.id, "TY", 6, "B")
            logger.info("Classes ensured.")
            
            await create_faculty(db, "FAC_CS_01", dept_cs.id)
            await create_faculty(db, "FAC_BBA_01", dept_bba.id)
            logger.info("Faculty ensured.")
            
            await create_student(db, "CS_AUTH_OK", dept_cs.id, cls_cs_6_a.id, 6)
            await create_student(db, "CS_AUTH_FAIL_SEM", dept_cs.id, cls_cs_5_a.id, 5)
            await create_student(db, "CS_AUTH_FAIL_DEPT", dept_bba.id, cls_bba_6_a.id, 6)
            await create_student(db, "CS_AUTH_FAIL_DIV", dept_cs.id, cls_cs_6_b.id, 6)
            logger.info("Students ensured.")
            
            await db.commit()
            logger.info("Phase 11B.4 Seed Data generation complete.")

        except Exception as e:
            await db.rollback()
            logger.error(f"Seeding failed: {e}")
            raise e

if __name__ == "__main__":
    asyncio.run(run_seeder())

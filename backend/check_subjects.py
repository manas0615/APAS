import asyncio
import os
from sqlalchemy import select
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker
from app.models.subject import Subject
from app.models.department import Department

DATABASE_URL = "postgresql+asyncpg://postgres:production_secure_password@localhost:5432/apas_db"

engine = create_async_engine(DATABASE_URL)
async_session = async_sessionmaker(engine, expire_on_commit=False)

async def check():
    async with async_session() as db:
        res = await db.execute(select(Subject))
        subjects = res.scalars().all()
        print(f"Total Subjects: {len(subjects)}")
        for s in subjects:
            print(f"- {s.subject_code} / {s.subject_name} / {s.credits} / {s.semester}")

if __name__ == "__main__":
    asyncio.run(check())

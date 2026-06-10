import asyncio
import os
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import text

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://postgres:postgres@db:5432/apas_db")
engine = create_async_engine(DATABASE_URL, echo=False)
async_session = sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)

async def run_audit():
    async with async_session() as session:
        print("\n--- FAILING SESSIONS (subject = 11) ---")
        res_sessions = await session.execute(text("""
            SELECT id, subject_name, classroom, latitude, longitude, 
                   front_left_latitude, front_left_longitude,
                   created_at
            FROM attendance_sessions
            ORDER BY created_at DESC
            LIMIT 20
        """))
        for row in res_sessions:
            print(f"Session {row[0]} | Subject: {row[1]} | Classroom Selected: {row[2]} | Created: {row[7]}")
            print(f"  Center: {row[3]}, {row[4]}")
            print(f"  LF: {row[5]}, {row[6]}")

asyncio.run(run_audit())

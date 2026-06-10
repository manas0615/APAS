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
        print("--- CLASSROOM TABLE ---")
        res_classrooms = await session.execute(text("SELECT id, name, center_latitude, center_longitude, front_left_latitude FROM classrooms WHERE name IN ('10', '11') ORDER BY name"))
        for row in res_classrooms:
            print(f"Classroom {row[1]} (ID: {row[0]}): Center: {row[2]}, {row[3]} | LF: {row[4]}")
            
        print("\n--- ATTENDANCE SESSIONS ---")
        # Let's get sessions that were created for Classroom 11.
        res_sessions = await session.execute(text("""
            SELECT id, classroom, latitude, longitude, 
                   front_left_latitude, front_left_longitude,
                   front_right_latitude, front_right_longitude,
                   back_left_latitude, back_left_longitude,
                   back_right_latitude, back_right_longitude,
                   created_at
            FROM attendance_sessions
            WHERE subject_name LIKE '%11%' OR classroom = '11' OR classroom = '10'
            ORDER BY created_at DESC
            LIMIT 10
        """))
        for row in res_sessions:
            print(f"Session {row[0]} | Classroom: {row[1]} | Created: {row[12]}")
            print(f"  Center: {row[2]}, {row[3]}")
            print(f"  LF: {row[4]}, {row[5]}")

asyncio.run(run_audit())

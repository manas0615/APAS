import asyncio
import os
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import text

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://postgres:postgres@db:5432/apas_db")
engine = create_async_engine(DATABASE_URL, echo=False)
async_session = sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)

async def extract_telemetry():
    async with async_session() as session:
        # Get C11 sessions in last 48 hours
        sessions_query = text("""
            SELECT id FROM attendance_sessions 
            WHERE classroom = '11' 
        """)
        session_ids = [str(row[0]) for row in await session.execute(sessions_query)]
        
        if not session_ids:
            print("No C11 sessions found in last 48 hours.")
            return

        session_list = "'" + "','".join(session_ids) + "'"

        print("--- Attendance Records (Accepted/Failed) ---")
        records_query = text(f"""
            SELECT marked_at, student_id, latitude, longitude, accuracy, distance_from_classroom, status, session_id 
            FROM attendance_records
            WHERE session_id IN ({session_list})
            ORDER BY marked_at DESC
        """)
        records = await session.execute(records_query)
        for row in records:
            print(f"Time: {row[0]}, Student: {row[1]}, Lat/Lon: {row[2]}, {row[3]}, Acc: {row[4]}, Dist: {row[5]}, Status: {row[6]}")

        print("\n--- Audit Logs ---")
        audit_query = text(f"""
            SELECT * FROM audit_logs LIMIT 5
        """)
        audit_logs = await session.execute(audit_query)
        for row in audit_logs:
            print(row)

asyncio.run(extract_telemetry())

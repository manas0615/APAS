import asyncio
import os
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import text

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://postgres:postgres@db:5432/apas_db")
engine = create_async_engine(DATABASE_URL, echo=False)
async_session = sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)

async def inspect():
    async with async_session() as session:
        print("--- Tables ---")
        tables = await session.execute(text("SELECT table_name FROM information_schema.tables WHERE table_schema='public'"))
        for row in tables:
            print(row[0])
            
        print("\n--- Columns in attendance_records ---")
        cols = await session.execute(text("SELECT column_name, data_type FROM information_schema.columns WHERE table_name='attendance_records'"))
        for row in cols:
            print(f"{row[0]}: {row[1]}")
            
        print("\n--- Columns in fraud_logs ---")
        cols = await session.execute(text("SELECT column_name, data_type FROM information_schema.columns WHERE table_name='fraud_logs'"))
        for row in cols:
            print(f"{row[0]}: {row[1]}")

asyncio.run(inspect())

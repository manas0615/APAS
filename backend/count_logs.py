import asyncio
import os
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import text

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://postgres:postgres@db:5432/apas_db")
engine = create_async_engine(DATABASE_URL, echo=False)
async_session = sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)

async def count_logs():
    async with async_session() as session:
        count = await session.execute(text("SELECT COUNT(*) FROM fraud_logs"))
        print(f"Total fraud logs: {count.scalar()}")

        types = await session.execute(text("SELECT fraud_type, COUNT(*) FROM fraud_logs GROUP BY fraud_type"))
        for row in types:
            print(f"Type: {row[0]}, Count: {row[1]}")

asyncio.run(count_logs())

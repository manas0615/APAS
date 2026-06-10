import asyncio
from uuid import uuid4

from sqlalchemy import select

from app.db.engine import async_session
from app.models.classroom import Classroom


async def seed():
    async with async_session() as db:
        result = await db.execute(select(Classroom).where(Classroom.name == "10"))
        existing = result.scalar_one_or_none()
        if existing:
            existing.center_latitude = 18.520705
            existing.center_longitude = 73.839106
            existing.radius_meters = 15
            existing.front_left_latitude = 18.520750
            existing.front_left_longitude = 73.839187
            existing.front_right_latitude = 18.520767
            existing.front_right_longitude = 73.839138
            existing.back_left_latitude = 18.520666
            existing.back_left_longitude = 73.839121
            existing.back_right_latitude = 18.520683
            existing.back_right_longitude = 73.839072
            print("Classroom 10 updated successfully.")
        else:
            classroom_10 = Classroom(
                id=uuid4(),
                name="10",
                center_latitude=18.520705,
                center_longitude=73.839106,
                radius_meters=15,
                front_left_latitude=18.520750,
                front_left_longitude=73.839187,
                front_right_latitude=18.520767,
                front_right_longitude=73.839138,
                back_left_latitude=18.520666,
                back_left_longitude=73.839121,
                back_right_latitude=18.520683,
                back_right_longitude=73.839072,
            )
            db.add(classroom_10)
            print("Classroom 10 seeded successfully.")
        
        await db.commit()

if __name__ == "__main__":
    asyncio.run(seed())

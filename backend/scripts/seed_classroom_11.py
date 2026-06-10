import asyncio
from uuid import uuid4

from sqlalchemy import select

from app.db.engine import async_session
from app.models.classroom import Classroom


async def seed():
    async with async_session() as db:
        result = await db.execute(select(Classroom).where(Classroom.name == "11"))
        existing = result.scalar_one_or_none()
        if existing:
            existing.center_latitude = 18.520681
            existing.center_longitude = 73.839095
            existing.radius_meters = 7
            existing.front_left_latitude = 18.520736
            existing.front_left_longitude = 73.839084
            existing.front_right_latitude = 18.520721
            existing.front_right_longitude = 73.839138
            existing.back_left_latitude = 18.520640
            existing.back_left_longitude = 73.839054
            existing.back_right_latitude = 18.520626
            existing.back_right_longitude = 73.839106
            print("Classroom 11 updated successfully.")
        else:
            classroom_11 = Classroom(
                id=uuid4(),
                name="11",
                center_latitude=18.520681,
                center_longitude=73.839095,
                radius_meters=7,
                front_left_latitude=18.520736,
                front_left_longitude=73.839084,
                front_right_latitude=18.520721,
                front_right_longitude=73.839138,
                back_left_latitude=18.520640,
                back_left_longitude=73.839054,
                back_right_latitude=18.520626,
                back_right_longitude=73.839106,
            )
            db.add(classroom_11)
            print("Classroom 11 seeded successfully.")
        
        await db.commit()

if __name__ == "__main__":
    asyncio.run(seed())

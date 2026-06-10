import asyncio
from uuid import uuid4

from sqlalchemy import select

from app.db.engine import async_session
from app.models.classroom import Classroom


async def seed():
    async with async_session() as db:
        result = await db.execute(select(Classroom).where(Classroom.name == "14"))
        existing = result.scalar_one_or_none()
        if existing:
            existing.center_latitude = 18.5208073
            existing.center_longitude = 73.8392680
            existing.radius_meters = 20
            existing.front_left_latitude = 18.520889
            existing.front_left_longitude = 73.839301
            existing.front_right_latitude = 18.520797
            existing.front_right_longitude = 73.839348
            existing.back_left_latitude = 18.520785
            existing.back_left_longitude = 73.839214
            existing.back_right_latitude = 18.520758
            existing.back_right_longitude = 73.839209
            print("Classroom 14 updated successfully.")
        else:
            classroom_14 = Classroom(
                id=uuid4(),
                name="14",
                center_latitude=18.5208073,
                center_longitude=73.8392680,
                radius_meters=20,
                front_left_latitude=18.520889,
                front_left_longitude=73.839301,
                front_right_latitude=18.520797,
                front_right_longitude=73.839348,
                back_left_latitude=18.520785,
                back_left_longitude=73.839214,
                back_right_latitude=18.520758,
                back_right_longitude=73.839209,
            )
            db.add(classroom_14)
            print("Classroom 14 seeded successfully.")

        await db.commit()


if __name__ == "__main__":
    asyncio.run(seed())

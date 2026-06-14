
import asyncio, uuid, sys
from app.db.session import SessionLocal
from app.services.analytics_service import get_student_analytics
from app.models.student import Student
from sqlalchemy import select

async def main():
    db = SessionLocal()
    st = (await db.execute(select(Student).limit(1))).scalar_one_or_none()
    if not st:
        print('No student found')
        return
    res = await get_student_analytics(db, st.id)
    print(res.model_dump_json(indent=2))
    await db.close()

asyncio.run(main())


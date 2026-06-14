import asyncio
from app.db.session import async_session_maker
from app.models.attendance_session import AttendanceSession
from sqlalchemy import select

async def main():
    async with async_session_maker() as session:
        result = await session.execute(select(AttendanceSession).where(AttendanceSession.id == '395118fd-1d19-461d-ab57-a9c77aed9390'))
        att_session = result.scalar_one_or_none()
        if att_session:
            print("Session Division:", repr(att_session.division))
            print("Session Semester:", repr(att_session.semester))
            if att_session.class_:
                print("Class Division:", repr(att_session.class_.division))
                print("Class Semester:", repr(att_session.class_.semester))
            else:
                print("No class loaded")
        else:
            print("Session not found")

asyncio.run(main())

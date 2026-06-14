import asyncio
from sqlalchemy import select
from app.db.engine import async_session
from app.models.attendance_session import AttendanceSession
from app.services.analytics.institutional_analytics import InstitutionalAnalytics

async def main():
    async with async_session() as session:
        # Check attendance sessions
        res = await session.execute(select(AttendanceSession))
        sessions = res.scalars().all()
        print(f"Total historical sessions preserved: {len(sessions)}")
        if sessions:
            print(f"Sample Session subject_name: {sessions[0].subject_name}, subject_id: {sessions[0].subject_id}")
            
        # Check analytics
        try:
            stats = await InstitutionalAnalytics.get_institutional_analytics(session)
            print("Analytics get_institutional_analytics() executed successfully.")
            print(f"Total Subjects tracked in analytics: {len(stats.get('subject_distribution', []))}")
        except Exception as e:
            print(f"Analytics Failed: {e}")

if __name__ == "__main__":
    asyncio.run(main())

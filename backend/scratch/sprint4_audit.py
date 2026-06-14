import asyncio
import uuid
import sys
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker
from sqlalchemy import select, update, func
from app.services.attendance.reporting_service import ReportingService
from app.db.engine import async_session

async def run_audit():
    async with async_session() as db:
        print("=== SEARCH AUDIT VERIFICATION ===")
        print("\nTest A - Subject Search: 'OS'")
        items, total = await ReportingService.list_sessions_history(db, 0, 10, search="OS")
        print(f"Total OS sessions: {total}")
        for i in items:
            print(f"- Subject: {i.get('subject_name', i.get('subject', ''))}, Faculty: {i.get('faculty_name', i.get('faculty', ''))}")
            
        print("\nTest B - Faculty Search: 'Priyanka'")
        items, total = await ReportingService.list_sessions_history(db, 0, 10, search="Priyanka")
        print(f"Total Priyanka sessions: {total}")
        for i in items:
            print(f"- Subject: {i.get('subject_name', i.get('subject', ''))}, Faculty: {i.get('faculty_name', i.get('faculty', ''))}")
            
        print("\nTest C - Combined Filters: 'OS', Semester=6")
        items, total = await ReportingService.list_sessions_history(db, 0, 10, search="OS", semester=6)
        print(f"Total OS, Sem 6 sessions: {total}")

if __name__ == "__main__":
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(run_audit())

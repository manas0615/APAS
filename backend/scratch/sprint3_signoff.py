import asyncio
import sys
import uuid
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker
from sqlalchemy import select, func, and_
from app.db.engine import async_session
from app.models.faculty import Faculty
from app.models.subject import Subject
from app.models.faculty_subject import FacultySubject
from app.models.attendance_session import AttendanceSession
from app.models.early_warning import EarlyWarning
from app.services.attendance.session_service import SessionService
from app.core.exceptions import AcademicAuthorizationError

async def audit():
    async with async_session() as db:
        print("=== PHASE 2: FACULTY SUBJECT ASSIGNMENT AUDIT ===")
        faculty_res = await db.execute(select(Faculty).limit(1))
        faculty = faculty_res.scalar_one_or_none()
        subject_res = await db.execute(select(Subject).limit(1))
        subject = subject_res.scalar_one_or_none()
        
        if faculty and subject:
            # Check existing assignment
            fs = await db.execute(select(FacultySubject).where(FacultySubject.faculty_id == faculty.id, FacultySubject.subject_id == subject.id))
            fs = fs.scalar_one_or_none()
            if not fs:
                db.add(FacultySubject(faculty_id=faculty.id, subject_id=subject.id))
                await db.commit()
                print(f"Assigned {subject.name} to {faculty.full_name}")
            else:
                print(f"Already assigned {subject.name} to {faculty.full_name}")

            # Try to get available classes / start session
            classes = await SessionService.get_available_classes(db, faculty.id)
            print(f"Available classes for session: {len(classes)}")
            
            # Now simulate Revoke
            # Instead of deleting, let's just see if get_available_classes still shows it if we delete
            if fs:
                await db.delete(fs)
                await db.commit()
                print("Revoked assignment")
                classes_after = await SessionService.get_available_classes(db, faculty.id)
                print(f"Available classes after revoke: {len(classes_after)}")
                
                # Restore it
                db.add(FacultySubject(faculty_id=faculty.id, subject_id=subject.id))
                await db.commit()
                print("Restored assignment")
        
        print("\n=== PHASE 3: EARLY WARNING OWNERSHIP ===")
        # Look at how faculty get early warnings
        # Is it from app.api.early_warning.routes? Or app.services.early_warning.py?
        # We will examine the codebase via file reads for this.

if __name__ == "__main__":
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(audit())

import asyncio
import sys
import os

# Add backend directory to sys.path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import select
from app.db.engine import SessionLocal
from app.models.student import Student
from app.models.subject import Subject
from app.models.class_ import Class
from app.models.student_enrollment import StudentEnrollment, EnrollmentType

async def run_migration():
    async with SessionLocal() as db:
        print("Starting StudentEnrollment Migration...")
        
        # 1. Fetch all subjects
        subjects_result = await db.execute(select(Subject))
        subjects = subjects_result.scalars().all()
        
        # 2. Fetch all students with their class
        students_result = await db.execute(select(Student))
        students = students_result.scalars().all()
        
        # 3. Fetch all classes to easily map them
        classes_result = await db.execute(select(Class))
        classes_map = {c.id: c for c in classes_result.scalars().all()}
        
        created_count = 0
        
        for student in students:
            if not student.department_id or not student.class_id:
                continue
            
            student_class = classes_map.get(student.class_id)
            if not student_class:
                continue
                
            # For each student, find matching subjects (same department and same semester as their class)
            for subject in subjects:
                subj_type = getattr(subject, 'subject_type', 'CORE')
                
                # We only auto-migrate CORE subjects (legacy matching rules)
                if subj_type == 'CORE':
                    if subject.department_id == student.department_id and subject.semester == student_class.semester:
                        
                        # Use the academic_year from the student's current class definition
                        academic_year = student_class.academic_year
                        semester_at_enrollment = student_class.semester
                        
                        # Check if enrollment already exists
                        existing = await db.execute(
                            select(StudentEnrollment).where(
                                StudentEnrollment.student_id == student.id,
                                StudentEnrollment.subject_id == subject.id,
                                StudentEnrollment.academic_year == academic_year,
                                StudentEnrollment.semester_at_enrollment == semester_at_enrollment
                            )
                        )
                        
                        if not existing.scalar_one_or_none():
                            enrollment = StudentEnrollment(
                                student_id=student.id,
                                subject_id=subject.id,
                                enrollment_type=EnrollmentType.REGULAR,
                                academic_year=academic_year,
                                semester_at_enrollment=semester_at_enrollment,
                                is_active=True
                            )
                            db.add(enrollment)
                            created_count += 1

        await db.commit()
        print(f"Migration Complete. Created {created_count} StudentEnrollment records.")

if __name__ == "__main__":
    asyncio.run(run_migration())

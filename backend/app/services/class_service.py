"""
APAS Backend — Class Service Layer

Business logic for managing classes, academic years, and bulk promotions.
"""

from uuid import UUID
from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import IntegrityError

from app.core.exceptions import DuplicateResourceError
from app.models.class_ import Class
from app.models.student import Student
from app.models.attendance_session import AttendanceSession
from app.schemas.metadata import ClassCreate, ClassUpdate, ClassResponse
from app.schemas.admin import StudentOut

class ClassService:

    @staticmethod
    async def create_class(db: AsyncSession, data: ClassCreate) -> Class:
        try:
            new_class = Class(
                department_id=data.department_id,
                semester=data.semester,
                division=data.division,
                academic_year=data.academic_year
            )
            db.add(new_class)
            await db.flush()
            await db.refresh(new_class)
            return new_class
        except IntegrityError:
            await db.rollback()
            raise DuplicateResourceError("Class with these exact details already exists.")

    @staticmethod
    async def get_class(db: AsyncSession, class_id: UUID) -> Class:
        result = await db.execute(select(Class).where(Class.id == class_id))
        class_obj = result.scalar_one_or_none()
        if not class_obj:
            raise ValueError("Class not found")
        return class_obj

    @staticmethod
    async def update_class(db: AsyncSession, class_id: UUID, data: ClassUpdate) -> Class:
        class_obj = await ClassService.get_class(db, class_id)
        
        try:
            if data.semester is not None:
                class_obj.semester = data.semester
            if data.division is not None:
                class_obj.division = data.division
            if data.academic_year is not None:
                class_obj.academic_year = data.academic_year
                
            await db.flush()
            await db.refresh(class_obj)
            return class_obj
        except IntegrityError:
            await db.rollback()
            raise DuplicateResourceError("Update would result in a duplicate class.")

    @staticmethod
    async def delete_class(db: AsyncSession, class_id: UUID) -> None:
        class_obj = await ClassService.get_class(db, class_id)
        
        # Verify no students assigned
        student_count = await db.scalar(select(func.count()).select_from(Student).where(Student.class_id == class_id))
        if student_count > 0:
            raise ValueError(f"Cannot delete class: {student_count} students are currently assigned.")
            
        # Verify no attendance sessions reference class
        session_count = await db.scalar(select(func.count()).select_from(AttendanceSession).where(AttendanceSession.class_id == class_id))
        if session_count > 0:
            raise ValueError(f"Cannot delete class: {session_count} attendance sessions reference this class.")
            
        await db.delete(class_obj)
        await db.flush()

    @staticmethod
    async def get_class_students(db: AsyncSession, class_id: UUID) -> list[Student]:
        # Just to ensure class exists
        await ClassService.get_class(db, class_id)
        
        result = await db.execute(select(Student).where(Student.class_id == class_id).order_by(Student.full_name))
        return list(result.scalars().all())

    @staticmethod
    async def promote_students(db: AsyncSession, data: "BulkPromoteRequest") -> "BulkPromoteResponse":
        from app.schemas.admin import BulkPromoteResponse

        source_class = await ClassService.get_class(db, data.source_class_id)
        target_class = await ClassService.get_class(db, data.target_class_id)

        errors = []
        if source_class.department_id != target_class.department_id:
            errors.append("Source and target classes must belong to the same department.")
        
        if not data.override_semester_check and target_class.semester <= source_class.semester:
            errors.append(f"Target semester ({target_class.semester}) must be greater than source semester ({source_class.semester}).")

        if errors and not data.dry_run:
            raise ValueError("Validation failed: " + "; ".join(errors))

        # Check eligibility
        eligible_students = await db.execute(
            select(Student).where(Student.id.in_(data.student_ids), Student.class_id == data.source_class_id)
        )
        eligible_ids = [s.id for s in eligible_students.scalars().all()]
        skipped_count = len(data.student_ids) - len(eligible_ids)

        if not data.dry_run and eligible_ids:
            await db.execute(
                update(Student).where(Student.id.in_(eligible_ids)).values(class_id=data.target_class_id)
            )
            await db.flush()

        msg = "Dry run completed." if data.dry_run else f"Successfully promoted {len(eligible_ids)} students."
        if errors:
            msg = "Validation errors found."

        return BulkPromoteResponse(
            success=len(errors) == 0,
            message=msg,
            eligible_count=len(eligible_ids),
            skipped_count=skipped_count,
            validation_errors=errors
        )

    @staticmethod
    async def rollover_academic_year(db: AsyncSession, data: "RolloverRequest") -> "RolloverResponse":
        from app.schemas.admin import RolloverResponse

        classes_to_clone = await db.execute(
            select(Class).where(Class.academic_year == data.source_academic_year)
        )
        source_classes = classes_to_clone.scalars().all()

        duplicates = 0
        to_create = 0

        for c in source_classes:
            existing = await db.scalar(
                select(Class).where(
                    Class.department_id == c.department_id,
                    Class.semester == c.semester,
                    Class.division == c.division,
                    Class.academic_year == data.target_academic_year
                )
            )
            if existing:
                duplicates += 1
            else:
                to_create += 1
                if not data.preview:
                    new_class = Class(
                        department_id=c.department_id,
                        semester=c.semester,
                        division=c.division,
                        academic_year=data.target_academic_year
                    )
                    db.add(new_class)

        if not data.preview and to_create > 0:
            await db.flush()

        msg = "Preview completed." if data.preview else f"Created {to_create} new classes."
        
        return RolloverResponse(
            success=True,
            message=msg,
            classes_to_create=to_create,
            duplicates_detected=duplicates
        )


"""
APAS Backend — Subject Service
"""

import uuid
from typing import Tuple, List
from sqlalchemy import select, delete
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import IntegrityError

from app.models.subject import Subject
from app.models.faculty_subject import FacultySubject
from app.schemas.subject import SubjectCreate, SubjectUpdate, FacultySubjectAssign


class SubjectService:
    @staticmethod
    async def create_subject(db: AsyncSession, data: SubjectCreate) -> Subject:
        subject = Subject(**data.model_dump())
        db.add(subject)
        try:
            await db.commit()
            await db.refresh(subject)
            return subject
        except IntegrityError as e:
            await db.rollback()
            raise ValueError(f"Database error: {str(e.orig)}")

    @staticmethod
    async def get_subjects(
        db: AsyncSession, 
        skip: int = 0, 
        limit: int = 100,
        department_id: uuid.UUID | None = None,
        search: str | None = None
    ) -> Tuple[List[Subject], int]:
        from sqlalchemy import or_, func
        
        query = select(Subject).order_by(Subject.created_at.desc())
        count_query = select(func.count()).select_from(Subject)

        if department_id:
            query = query.where(Subject.department_id == department_id)
            count_query = count_query.where(Subject.department_id == department_id)

        if search:
            search_pattern = f"%{search}%"
            search_condition = or_(
                Subject.subject_code.ilike(search_pattern),
                Subject.subject_name.ilike(search_pattern)
            )
            query = query.where(search_condition)
            count_query = count_query.where(search_condition)

        # Total count
        total_result = await db.execute(count_query)
        total = total_result.scalar() or 0

        # Paginated results
        query = query.offset(skip).limit(limit)
        result = await db.execute(query)
        subjects = list(result.scalars().all())
        
        return subjects, total

    @staticmethod
    async def update_subject(db: AsyncSession, subject_id: uuid.UUID, data: SubjectUpdate) -> Subject:
        result = await db.execute(select(Subject).where(Subject.id == subject_id))
        subject = result.scalar_one_or_none()
        if not subject:
            raise ValueError("Subject not found")

        update_data = data.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(subject, key, value)

        await db.commit()
        await db.refresh(subject)
        return subject

    @staticmethod
    async def delete_subject(db: AsyncSession, subject_id: uuid.UUID) -> None:
        result = await db.execute(select(Subject).where(Subject.id == subject_id))
        subject = result.scalar_one_or_none()
        if not subject:
            raise ValueError("Subject not found")
        await db.delete(subject)
        await db.commit()

    @staticmethod
    async def assign_faculty_subject(db: AsyncSession, faculty_id: uuid.UUID, data: FacultySubjectAssign) -> FacultySubject:
        fs = FacultySubject(faculty_id=faculty_id, subject_id=data.subject_id)
        db.add(fs)
        try:
            await db.commit()
            await db.refresh(fs)
            return fs
        except IntegrityError:
            await db.rollback()
            raise ValueError("Assignment already exists or invalid references.")

    @staticmethod
    async def get_faculty_subjects(db: AsyncSession, faculty_id: uuid.UUID) -> Tuple[List[FacultySubject], int]:
        query = select(FacultySubject).where(FacultySubject.faculty_id == faculty_id)
        result = await db.execute(query)
        assignments = list(result.scalars().all())
        return assignments, len(assignments)

    @staticmethod
    async def remove_faculty_subject(db: AsyncSession, faculty_id: uuid.UUID, subject_id: uuid.UUID) -> None:
        await db.execute(
            delete(FacultySubject)
            .where(FacultySubject.faculty_id == faculty_id)
            .where(FacultySubject.subject_id == subject_id)
        )
        await db.commit()

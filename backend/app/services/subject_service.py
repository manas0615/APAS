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
    async def get_subjects(db: AsyncSession, skip: int = 0, limit: int = 100) -> Tuple[List[Subject], int]:
        result = await db.execute(select(Subject).offset(skip).limit(limit))
        subjects = list(result.scalars().all())
        count_result = await db.execute(select(Subject))
        return subjects, len(list(count_result.scalars().all()))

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

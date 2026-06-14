"""
APAS Backend — Subject Schemas
"""

from typing import Optional
from uuid import UUID
from datetime import datetime
from pydantic import BaseModel, ConfigDict


class SubjectBase(BaseModel):
    subject_code: str
    subject_name: str
    department_id: UUID
    semester: Optional[int] = None
    credits: Optional[int] = None
    is_active: bool = True


class SubjectCreate(SubjectBase):
    pass


class SubjectUpdate(BaseModel):
    subject_code: Optional[str] = None
    subject_name: Optional[str] = None
    department_id: Optional[UUID] = None
    semester: Optional[int] = None
    credits: Optional[int] = None
    is_active: Optional[bool] = None


class SubjectOut(SubjectBase):
    id: UUID
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class FacultySubjectAssign(BaseModel):
    subject_id: UUID


class FacultySubjectOut(BaseModel):
    id: UUID
    faculty_id: UUID
    subject_id: UUID
    assigned_at: datetime
    subject: SubjectOut

    model_config = ConfigDict(from_attributes=True)


class SubjectListResponse(BaseModel):
    success: bool = True
    message: str = "OK"
    data: list[SubjectOut]
    total: int


class FacultySubjectListResponse(BaseModel):
    success: bool = True
    message: str = "OK"
    data: list[FacultySubjectOut]
    total: int

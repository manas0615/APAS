"""
APAS Backend — Metadata Schemas
"""
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict

class DepartmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    name: str
    code: str

class ClassResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    department_id: UUID
    semester: int
    division: str
    academic_year: str
    
class DepartmentListResponse(BaseModel):
    success: bool = True
    message: str = "OK"
    data: list[DepartmentResponse]

class ClassListResponse(BaseModel):
    success: bool = True
    message: str = "OK"
    data: list[ClassResponse]

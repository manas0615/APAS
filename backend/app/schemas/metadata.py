"""
APAS Backend — Metadata Schemas
"""
from uuid import UUID
from pydantic import BaseModel, ConfigDict, computed_field

class DepartmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    name: str
    code: str

class ClassCreate(BaseModel):
    department_id: UUID
    semester: int
    division: str
    academic_year: str

class ClassUpdate(BaseModel):
    semester: int | None = None
    division: str | None = None
    academic_year: str | None = None

class ClassResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    department_id: UUID
    semester: int
    division: str
    academic_year: str

    @computed_field
    def display_name(self) -> str:
        div = self.division if self.division and self.division != "None" else ""
        div_str = f" - {div}" if div else ""
        return f"Semester {self.semester}{div_str} ({self.academic_year})"
    
class DepartmentListResponse(BaseModel):
    success: bool = True
    message: str = "OK"
    data: list[DepartmentResponse]

class ClassListResponse(BaseModel):
    success: bool = True
    message: str = "OK"
    data: list[ClassResponse]

"""
APAS Backend — Metadata API Routes
"""
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import get_db, require_roles
from app.models.department import Department
from app.models.class_ import Class
from app.schemas.metadata import DepartmentListResponse, ClassListResponse, DepartmentResponse, ClassResponse

router = APIRouter()

@router.get("/departments", response_model=DepartmentListResponse)
async def get_departments(
    db: AsyncSession = Depends(get_db),
    current_user = Depends(require_roles("ADMIN", "FACULTY"))
):
    """Get all departments"""
    result = await db.execute(select(Department).order_by(Department.name))
    departments = result.scalars().all()
    return DepartmentListResponse(data=[DepartmentResponse.model_validate(d) for d in departments])

@router.get("/classes", response_model=ClassListResponse)
async def get_classes(
    department_id: Optional[UUID] = None,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(require_roles("ADMIN", "FACULTY"))
):
    """Get classes, optionally filtered by department"""
    stmt = select(Class).order_by(Class.academic_year, Class.semester, Class.division)
    if department_id:
        stmt = stmt.where(Class.department_id == department_id)
        
    result = await db.execute(stmt)
    classes = result.scalars().all()
    return ClassListResponse(data=[ClassResponse.model_validate(c) for c in classes])

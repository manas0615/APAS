"""
APAS Backend — Faculty Routes
"""

from typing import Tuple
from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.auth.dependencies import require_faculty
from app.db.session import get_db
from app.schemas.subject import FacultySubjectListResponse
from app.services.subject_service import SubjectService

router = APIRouter(prefix="/faculty", tags=["Faculty"])


@router.get(
    "/subjects",
    response_model=FacultySubjectListResponse,
    summary="List Assigned Subjects",
    description="Returns a list of subjects assigned to the currently logged-in faculty member.",
)
async def get_my_subjects(
    current_user: Tuple[UUID, str] = Depends(require_faculty),
    db: AsyncSession = Depends(get_db),
):
    faculty_id, _ = current_user
    assignments, total = await SubjectService.get_faculty_subjects(db, faculty_id)
    return FacultySubjectListResponse(data=assignments, total=total)

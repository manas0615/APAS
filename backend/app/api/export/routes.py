"""
APAS Backend — Export API Routes
"""

from typing import Tuple
from uuid import UUID
from datetime import datetime

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
from datetime import date

from app.api.auth.dependencies import require_faculty
from app.db.session import get_db
from app.services.export_service import ExportService
import io

router = APIRouter(prefix="/export", tags=["Export"])


@router.get(
    "/faculty/students/csv",
    summary="Export Faculty Students CSV",
    description="Export aggregated student attendance for all sessions owned by the faculty.",
)
async def export_faculty_students_csv(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    current_user: Tuple[UUID, str] = Depends(require_faculty),
    db: AsyncSession = Depends(get_db),
):
    faculty_id, _ = current_user
    csv_content = await ExportService.generate_faculty_students_csv(db, faculty_id, start_date=start_date, end_date=end_date)
    
    stream = io.StringIO(csv_content)
    date_str = datetime.now().strftime("%Y%m%d_%H%M")
    filename = f"faculty_students_analytics_{date_str}.csv"
    
    return StreamingResponse(
        iter([stream.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


@router.get(
    "/faculty/sessions/{session_id}/csv",
    summary="Export Session Attendance CSV",
    description="Export attendance list for a specific session.",
)
async def export_session_attendance_csv(
    session_id: UUID,
    current_user: Tuple[UUID, str] = Depends(require_faculty),
    db: AsyncSession = Depends(get_db),
):
    faculty_id, _ = current_user
    csv_content = await ExportService.generate_session_attendance_csv(db, session_id, faculty_id)
    
    stream = io.StringIO(csv_content)
    date_str = datetime.now().strftime("%Y%m%d_%H%M")
    filename = f"session_attendance_{session_id}_{date_str}.csv"
    
    return StreamingResponse(
        iter([stream.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

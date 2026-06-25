import io
from typing import Tuple, Optional
from uuid import UUID
from datetime import date, datetime
from fastapi import APIRouter, Depends, Query, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.auth.dependencies import require_faculty, require_student, require_roles
from app.db.session import get_db
from app.models.faculty import Faculty
from app.services.report_service import ReportService
from app.services.advanced_export_service import AdvancedExportService
from app.schemas.reports import FacultyReportResponse, StudentReportResponse

router = APIRouter(prefix="/reports", tags=["Reports"])

@router.get(
    "/faculty",
    response_model=FacultyReportResponse,
    summary="Get Faculty Report Data",
    description="Fetch chart-friendly data for faculty advanced reporting."
)
async def get_faculty_report(
    report_type: str = Query("custom"),
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    subject_name: Optional[str] = Query(None),
    faculty_id: Optional[UUID] = Query(None),
    current_user: Tuple[UUID, str] = Depends(require_roles("ADMIN", "FACULTY")),
    db: AsyncSession = Depends(get_db),
):
    if start_date and end_date and end_date < start_date:
        raise HTTPException(status_code=400, detail="end_date cannot be earlier than start_date")

    user_id, role = current_user
    if role == "ADMIN":
        if not faculty_id:
            raise HTTPException(status_code=400, detail="Admin must provide a faculty_id")
        target_faculty_id = faculty_id
    else:
        target_faculty_id = user_id

    return await ReportService.get_faculty_report_data(db, target_faculty_id, start_date, end_date, subject_name)

@router.get("/faculty/export/pdf")
async def export_faculty_report_pdf(
    report_type: str = Query("custom"),
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    subject_name: Optional[str] = Query(None),
    faculty_id: Optional[UUID] = Query(None),
    current_user: Tuple[UUID, str] = Depends(require_roles("ADMIN", "FACULTY")),
    db: AsyncSession = Depends(get_db),
):
    if start_date and end_date and end_date < start_date:
        raise HTTPException(status_code=400, detail="end_date cannot be earlier than start_date")

    user_id, role = current_user
    if role == "ADMIN":
        if not faculty_id:
            raise HTTPException(status_code=400, detail="Admin must provide a faculty_id")
        target_faculty_id = faculty_id
        faculty = await db.get(Faculty, target_faculty_id)
        name = faculty.full_name if faculty else "Admin generated"
    else:
        target_faculty_id = user_id
        name = "Faculty Member"

    report_data = await ReportService.get_faculty_report_data(db, target_faculty_id, start_date, end_date, subject_name)
    
    period = f"{start_date} to {end_date}" if start_date and end_date else report_type.capitalize()
    pdf_bytes = AdvancedExportService.generate_faculty_pdf_report(report_data, name, "Not Specified", period)
    
    filename = f"faculty_report_{report_type}_{datetime.now().strftime('%Y%m%d')}.pdf"
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

@router.get("/faculty/export/csv")
async def export_faculty_report_csv(
    report_type: str = Query("custom"),
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    subject_name: Optional[str] = Query(None),
    faculty_id: Optional[UUID] = Query(None),
    current_user: Tuple[UUID, str] = Depends(require_roles("ADMIN", "FACULTY")),
    db: AsyncSession = Depends(get_db),
):
    if start_date and end_date and end_date < start_date:
        raise HTTPException(status_code=400, detail="end_date cannot be earlier than start_date")

    user_id, role = current_user
    if role == "ADMIN":
        if not faculty_id:
            raise HTTPException(status_code=400, detail="Admin must provide a faculty_id")
        target_faculty_id = faculty_id
    else:
        target_faculty_id = user_id

    report_data = await ReportService.get_faculty_report_data(db, target_faculty_id, start_date, end_date, subject_name)
    csv_str = AdvancedExportService.generate_csv_report(report_data)
    
    filename = f"faculty_report_{report_type}_{datetime.now().strftime('%Y%m%d')}.csv"
    return StreamingResponse(
        io.StringIO(csv_str),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


@router.get(
    "/student",
    response_model=StudentReportResponse,
    summary="Get Student Report Data"
)
async def get_student_report(
    report_type: str = Query("custom"),
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    subject_name: Optional[str] = Query(None),
    current_user: Tuple[UUID, str] = Depends(require_student),
    db: AsyncSession = Depends(get_db),
):
    if start_date and end_date and end_date < start_date:
        raise HTTPException(status_code=400, detail="end_date cannot be earlier than start_date")

    student_id, name = current_user
    return await ReportService.get_student_report_data(db, student_id, start_date, end_date, subject_name)

@router.get("/student/export/pdf")
async def export_student_report_pdf(
    report_type: str = Query("custom"),
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    subject_name: Optional[str] = Query(None),
    current_user: Tuple[UUID, str] = Depends(require_student),
    db: AsyncSession = Depends(get_db),
):
    if start_date and end_date and end_date < start_date:
        raise HTTPException(status_code=400, detail="end_date cannot be earlier than start_date")

    student_id, name = current_user
    report_data = await ReportService.get_student_report_data(db, student_id, start_date, end_date, subject_name)
    
    period = f"{start_date} to {end_date}" if start_date and end_date else report_type.capitalize()
    pdf_bytes = AdvancedExportService.generate_student_pdf_report(report_data, name, "PRN", period)
    
    filename = f"student_report_{report_type}_{datetime.now().strftime('%Y%m%d')}.pdf"
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

@router.get("/student/export/csv")
async def export_student_report_csv(
    report_type: str = Query("custom"),
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    subject_name: Optional[str] = Query(None),
    current_user: Tuple[UUID, str] = Depends(require_student),
    db: AsyncSession = Depends(get_db),
):
    if start_date and end_date and end_date < start_date:
        raise HTTPException(status_code=400, detail="end_date cannot be earlier than start_date")

    student_id, name = current_user
    report_data = await ReportService.get_student_report_data(db, student_id, start_date, end_date, subject_name)
    csv_str = AdvancedExportService.generate_csv_report(report_data)
    
    filename = f"student_report_{report_type}_{datetime.now().strftime('%Y%m%d')}.csv"
    return StreamingResponse(
        io.StringIO(csv_str),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

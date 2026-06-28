"""
APAS Backend — Attendance API Routes

Endpoints for Phase 3 Attendance Engine.
"""

from typing import Tuple
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Request
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
import io
from app.core.rate_limit import limiter

from app.api.auth.dependencies import get_current_user, require_faculty, require_student, require_roles
from app.db.session import get_db
from app.schemas.attendance import (
    AbsentStudentsResponse,
    ActiveSessionsResponse,
    AttendanceHistoryResponse,
    ClassListResponse,
    EndSessionResponse,
    FraudLogsResponse,
    LiveSessionResponse,
    MarkAttendanceRequest,
    MarkAttendanceResponse,
    SessionReportResponse,
    SessionHistoryPaginatedResponse,
    StartSessionRequest,
    StartSessionResponse,
    TokenResponse,
)
from app.services.attendance_service import AttendanceService
from app.services.export_service import ExportService
from app.services.governance_service import GovernanceService

router = APIRouter(prefix="/attendance", tags=["Attendance"])


# ══════════════════════════════════════════════════
# FACULTY ENDPOINTS (Session Management)
# ══════════════════════════════════════════════════

@router.get(
    "/classes",
    response_model=ClassListResponse,
    summary="List Available Classes",
    description="List all available classes for session creation (Faculty only).",
)
async def list_available_classes(
    current_user: Tuple[UUID, str] = Depends(require_faculty),
    db: AsyncSession = Depends(get_db),
):
    data = await AttendanceService.get_available_classes(db)
    return ClassListResponse(data=data)

@router.post(
    "/sessions/start",
    response_model=StartSessionResponse,
    summary="Start Attendance Session",
    description="Start a new attendance session for a subject (Faculty only).",
)
async def start_session(
    body: StartSessionRequest,
    current_user: Tuple[UUID, str] = Depends(require_faculty),
    db: AsyncSession = Depends(get_db),
):
    faculty_id, _ = current_user
    data = await AttendanceService.start_session(
        db=db,
        faculty_id=faculty_id,
        data=body,
    )
    return StartSessionResponse(data=data)


@router.post(
    "/sessions/end/{session_id}",
    response_model=EndSessionResponse,
    summary="End Attendance Session",
    description="End an active attendance session (Faculty only).",
)
async def end_session(
    session_id: UUID,
    current_user: Tuple[UUID, str] = Depends(require_faculty),
    db: AsyncSession = Depends(get_db),
):
    faculty_id, _ = current_user
    data = await AttendanceService.end_session(
        db=db,
        session_id=session_id,
        faculty_id=faculty_id,
    )
    return EndSessionResponse(data=data)


@router.get(
    "/sessions/{session_id}/token",
    response_model=TokenResponse,
    summary="Get Session Token",
    description="Get the current token for a session (Faculty only).",
)
async def get_session_token(
    session_id: UUID,
    current_user: Tuple[UUID, str] = Depends(require_faculty),
    db: AsyncSession = Depends(get_db),
):
    faculty_id, _ = current_user
    data = await AttendanceService.get_session_token(
        db=db,
        session_id=session_id,
        faculty_id=faculty_id,
    )
    return TokenResponse(**data)


@router.post(
    "/sessions/{session_id}/broadcast/start",
    summary="Start Broadcasting",
    description="Start broadcasting the session (Faculty only).",
)
async def start_broadcast(
    session_id: UUID,
    current_user: Tuple[UUID, str] = Depends(require_faculty),
    db: AsyncSession = Depends(get_db),
):
    faculty_id, _ = current_user
    await AttendanceService.set_broadcasting_state(db, session_id, faculty_id, True)
    return {"success": True}


@router.post(
    "/sessions/{session_id}/broadcast/stop",
    summary="Stop Broadcasting",
    description="Stop broadcasting the session (Faculty only).",
)
async def stop_broadcast(
    session_id: UUID,
    current_user: Tuple[UUID, str] = Depends(require_faculty),
    db: AsyncSession = Depends(get_db),
):
    faculty_id, _ = current_user
    await AttendanceService.set_broadcasting_state(db, session_id, faculty_id, False)
    return {"success": True}


@router.get(
    "/sessions/{session_id}/live",
    response_model=LiveSessionResponse,
    summary="Live Session Stats",
    description="Get live attendance stats and list of students for a session (Faculty only).",
)
async def get_live_session_stats(
    session_id: UUID,
    current_user: Tuple[UUID, str] = Depends(require_roles("FACULTY", "ADMIN")),
    db: AsyncSession = Depends(get_db),
):
    user_id, role = current_user
    faculty_id = user_id if role == "FACULTY" else None
    data = await AttendanceService.get_live_session_stats(
        db=db,
        session_id=session_id,
        faculty_id=faculty_id,
    )
    return LiveSessionResponse(data=data)


@router.get(
    "/sessions/{session_id}/report",
    response_model=SessionReportResponse,
    summary="Session Report",
    description="Get operational metrics and session report (Faculty only).",
)
async def get_session_report(
    session_id: UUID,
    current_user: Tuple[UUID, str] = Depends(require_faculty),
    db: AsyncSession = Depends(get_db),
):
    faculty_id, _ = current_user
    data = await AttendanceService.get_session_report(
        db=db, session_id=session_id, faculty_id=faculty_id
    )
    return SessionReportResponse(data=data)





@router.get(
    "/sessions/{session_id}/absent",
    response_model=AbsentStudentsResponse,
    summary="Absent Students",
    description="Get students who were absent in a session (Faculty only).",
)
async def get_session_absent(
    session_id: UUID,
    current_user: Tuple[UUID, str] = Depends(require_roles("FACULTY", "ADMIN")),
    db: AsyncSession = Depends(get_db),
):
    user_id, role = current_user
    faculty_id = user_id if role == "FACULTY" else None
    data = await AttendanceService.get_absent_students(
        db=db, session_id=session_id, faculty_id=faculty_id
    )
    return AbsentStudentsResponse(data=data)


@router.get(
    "/sessions/{session_id}/fraud-logs",
    response_model=FraudLogsResponse,
    summary="Session Fraud Logs",
    description="Get fraud logs for a session (Faculty only).",
)
async def get_session_fraud_logs(
    session_id: UUID,
    current_user: Tuple[UUID, str] = Depends(require_roles("FACULTY", "ADMIN")),
    db: AsyncSession = Depends(get_db),
):
    user_id, role = current_user
    faculty_id = user_id if role == "FACULTY" else None
    data = await AttendanceService.get_session_fraud_logs(
        db=db,
        session_id=session_id,
        faculty_id=faculty_id,
    )
    return FraudLogsResponse(data=data)


@router.get(
    "/sessions/{session_id}/export/pdf",
    summary="Export Session PDF",
    description="Generate an official PDF attendance report (Faculty only).",
)
async def export_session_pdf(
    session_id: UUID,
    current_user: Tuple[UUID, str] = Depends(require_faculty),
    db: AsyncSession = Depends(get_db),
):
    faculty_id, _ = current_user
    report = await AttendanceService.get_session_report(db, session_id, faculty_id)
    present = await AttendanceService.get_live_session_stats(db, session_id, faculty_id)
    absent = await AttendanceService.get_absent_students(db, session_id, faculty_id)
    fraud = await AttendanceService.get_session_fraud_logs(db, session_id, faculty_id)
    
    pdf_bytes = ExportService.generate_session_pdf_report(report, present.get('students', []), absent, fraud)
    
    await GovernanceService.log_audit(
        db=db,
        action_type="EXPORT_REPORT",
        actor_id=faculty_id,
        actor_role="FACULTY",
        entity_type="AttendanceSession",
        entity_id=str(session_id),
        details={"export_format": "PDF", "report_type": "session_summary"}
    )
    
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=session_{session_id}_report.pdf"}
    )


@router.get(
    "/sessions/{session_id}/export/csv",
    summary="Export Session CSV",
    description="Generate an official CSV attendance report (Faculty only).",
)
async def export_session_csv(
    session_id: UUID,
    current_user: Tuple[UUID, str] = Depends(require_faculty),
    db: AsyncSession = Depends(get_db),
):
    faculty_id, _ = current_user
    report = await AttendanceService.get_session_report(db, session_id, faculty_id)
    present = await AttendanceService.get_live_session_stats(db, session_id, faculty_id)
    absent = await AttendanceService.get_absent_students(db, session_id, faculty_id)
    fraud = await AttendanceService.get_session_fraud_logs(db, session_id, faculty_id)
    
    csv_str = ExportService.generate_session_csv_report(report, present.get('students', []), absent, fraud)
    
    await GovernanceService.log_audit(
        db=db,
        action_type="EXPORT_REPORT",
        actor_id=faculty_id,
        actor_role="FACULTY",
        entity_type="AttendanceSession",
        entity_id=str(session_id),
        details={"export_format": "CSV", "report_type": "session_summary"}
    )
    
    return StreamingResponse(
        io.StringIO(csv_str),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=session_{session_id}_report.csv"}
    )


@router.get(
    "/sessions/active",
    response_model=ActiveSessionsResponse,
    summary="List Active Sessions",
    description="List all currently active attendance sessions.",
)
async def list_active_sessions(
    class_id: UUID | None = Query(None, description="Filter by class UUID"),
    current_user: Tuple[UUID, str] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user_id, role = current_user
    
    data = await AttendanceService.get_active_sessions(db=db)
    
    if role == "STUDENT":
        from app.models.student import Student
        from app.models.student_enrollment import StudentEnrollment
        from sqlalchemy import select
        
        # Get student's class
        result = await db.execute(select(Student.class_id).where(Student.id == user_id))
        student_class_id = result.scalar_one_or_none()
        
        # Get explicitly enrolled subjects
        enr_result = await db.execute(
            select(StudentEnrollment.subject_id)
            .where(StudentEnrollment.student_id == user_id, StudentEnrollment.is_active == True)
        )
        enrolled_subject_ids = [str(row[0]) for row in enr_result.all()]
        
        # Filter sessions: must be for their class OR a subject they are enrolled in
        filtered_data = []
        for s in data:
            s_class_id = str(s.get("class_id", ""))
            s_subj_id = str(s.get("subject", {}).get("id", ""))
            if (student_class_id and s_class_id == str(student_class_id)) or (s_subj_id in enrolled_subject_ids):
                filtered_data.append(s)
        data = filtered_data

    return ActiveSessionsResponse(data=data)


@router.get(
    "/faculty/students/{student_id}/history",
    response_model=AttendanceHistoryResponse,
    summary="Student Attendance History (Faculty)",
    description="Get attendance history for a specific student (Faculty only).",
)
async def get_faculty_student_history(
    student_id: UUID,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    current_user: Tuple[UUID, str] = Depends(require_faculty),
    db: AsyncSession = Depends(get_db),
):
    faculty_id, _ = current_user
    # Reuse student history logic
    data, total = await AttendanceService.get_attendance_history(
        db=db,
        student_id=student_id,
        skip=skip,
        limit=limit,
        faculty_id=faculty_id,
    )
    return AttendanceHistoryResponse(data=data, total=total)


# ══════════════════════════════════════════════════
# STUDENT ENDPOINTS (Attendance Marking)
# ══════════════════════════════════════════════════

@router.post(
    "/mark",
    response_model=MarkAttendanceResponse,
    summary="Mark Attendance",
    description="Submit an attendance token to mark attendance (Student only).",
)
@limiter.limit("3/minute")
async def mark_attendance(
    request: Request,
    body: MarkAttendanceRequest,
    current_user: Tuple[UUID, str] = Depends(require_student),
    db: AsyncSession = Depends(get_db),
):
    student_id, _ = current_user
    data = await AttendanceService.mark_attendance(
        db=db,
        student_id=student_id,
        data=body,
    )
    return MarkAttendanceResponse(data=data)


@router.get(
    "/history",
    response_model=AttendanceHistoryResponse,
    summary="Attendance History",
    description="Get attendance history for the current student.",
)
async def get_attendance_history(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    current_user: Tuple[UUID, str] = Depends(require_student),
    db: AsyncSession = Depends(get_db),
):
    student_id, _ = current_user
    data, total = await AttendanceService.get_attendance_history(
        db=db,
        student_id=student_id,
        skip=skip,
        limit=limit,
    )
    return AttendanceHistoryResponse(data=data, total=total)


@router.get(
    '/sessions/history',
    response_model=SessionHistoryPaginatedResponse,
    summary='Get Session History',
)
async def get_session_history(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: Tuple[UUID, str] = Depends(require_faculty),
    db: AsyncSession = Depends(get_db),
):
    faculty_id, _ = current_user
    skip = (page - 1) * page_size
    items, total = await AttendanceService.list_sessions_history(
        db=db, skip=skip, limit=page_size, faculty_id=faculty_id
    )
    import math
    return SessionHistoryPaginatedResponse(
        items=items, total=total, page=page, page_size=page_size, total_pages=math.ceil(total / page_size) if total > 0 else 0
    )

@router.get(
    '/sessions/{session_id}',
    response_model=SessionReportResponse,
    summary='Get Session Details',
)
async def get_session_details(
    session_id: UUID,
    current_user: Tuple[UUID, str] = Depends(require_faculty),
    db: AsyncSession = Depends(get_db),
):
    faculty_id, _ = current_user
    data = await AttendanceService.get_session_report(db, session_id, faculty_id)
    return SessionReportResponse(data=data)

@router.post(
    '/sessions/{session_id}/export/pdf',
    summary='Export Session PDF',
)
async def export_session_pdf(
    session_id: UUID,
    current_user: Tuple[UUID, str] = Depends(require_faculty),
    db: AsyncSession = Depends(get_db),
):
    faculty_id, _ = current_user
    report = await AttendanceService.get_session_report(db, session_id, faculty_id)
    pdf_bytes = ExportService.generate_session_pdf_report(report)
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type='application/pdf',
        headers={'Content-Disposition': f'attachment; filename=session_{session_id}.pdf'}
    )

@router.post(
    '/sessions/{session_id}/export/csv',
    summary='Export Session CSV',
)
async def export_session_csv(
    session_id: UUID,
    current_user: Tuple[UUID, str] = Depends(require_faculty),
    db: AsyncSession = Depends(get_db),
):
    faculty_id, _ = current_user
    report = await AttendanceService.get_session_report(db, session_id, faculty_id)
    csv_str = ExportService.generate_session_csv_report(report)
    return StreamingResponse(
        io.StringIO(csv_str),
        media_type='text/csv',
        headers={'Content-Disposition': f'attachment; filename=session_{session_id}.csv'}
    )

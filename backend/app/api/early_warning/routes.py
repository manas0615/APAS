from typing import List, Optional, Tuple
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import desc, select

from app.api.auth.dependencies import get_current_user, require_admin
from app.db.session import get_db
from app.models.early_warning import EarlyWarningAlert
from app.models.student import Student
from app.models.attendance_session import AttendanceSession
from app.schemas.early_warning import EarlyWarningAlertResponse, AlertResolveRequest

router = APIRouter(tags=["Early Warning Engine"])


@router.get("/alerts", response_model=List[EarlyWarningAlertResponse])
async def get_alerts(
    status: Optional[str] = Query(None, description="'resolved' or 'active'"),
    severity: Optional[str] = Query(None),
    department_id: Optional[uuid.UUID] = Query(None),
    student_id: Optional[uuid.UUID] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: Tuple[uuid.UUID, str] = Depends(get_current_user),
):
    """Get early warning alerts based on role and filters."""
    user_id, role = current_user

    stmt = select(EarlyWarningAlert).join(Student, EarlyWarningAlert.student_id == Student.id)

    if role == "STUDENT":
        # Usually students don't see this, but if they do, only their own
        stmt = stmt.where(EarlyWarningAlert.student_id == user_id)
    elif role == "FACULTY":
        # Faculty sees alerts for students in classes they teach
        class_ids_subq = select(AttendanceSession.class_id).where(
            AttendanceSession.faculty_id == user_id
        ).distinct()
        stmt = stmt.where(Student.class_id.in_(class_ids_subq))
    elif role == "ADMIN":
        # Admin sees all
        pass

    # Apply filters
    if status == "resolved":
        stmt = stmt.where(EarlyWarningAlert.is_resolved == True)
    elif status == "active":
        stmt = stmt.where(EarlyWarningAlert.is_resolved == False)

    if severity:
        stmt = stmt.where(EarlyWarningAlert.severity == severity.upper())

    if department_id:
        stmt = stmt.where(Student.department_id == department_id)

    if student_id:
        stmt = stmt.where(EarlyWarningAlert.student_id == student_id)

    stmt = stmt.order_by(desc(EarlyWarningAlert.created_at))
    result = await db.execute(stmt)
    return result.scalars().all()


@router.post("/alerts/{alert_id}/resolve", response_model=EarlyWarningAlertResponse)
async def resolve_alert(
    alert_id: uuid.UUID,
    payload: AlertResolveRequest,
    db: AsyncSession = Depends(get_db),
    current_user: Tuple[uuid.UUID, str] = Depends(require_admin),
):
    """Resolve an alert manually (Admin only)."""
    user_id, role = current_user

    stmt = select(EarlyWarningAlert).where(EarlyWarningAlert.id == alert_id)
    result = await db.execute(stmt)
    alert = result.scalar_one_or_none()
    
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    
    if alert.is_resolved:
        raise HTTPException(status_code=400, detail="Alert already resolved")

    alert.is_resolved = True
    from datetime import datetime, timezone
    alert.resolved_at = datetime.now(timezone.utc)
    alert.resolved_by = payload.admin_id

    await db.commit()
    await db.refresh(alert)
    return alert

from typing import List, Optional, Tuple
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import desc, select, and_

from app.api.auth.dependencies import get_current_user, require_admin
from app.db.session import get_db
from app.models.early_warning import EarlyWarningAlert
from app.models.student import Student
from app.models.class_ import Class
from app.models.subject import Subject
from app.models.faculty_subject import FacultySubject
from app.schemas.early_warning import EarlyWarningAlertResponse, AlertResolveRequest, AlertStatusUpdateRequest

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
        # Faculty sees alerts for students in classes matching their assigned subjects
        class_ids_subq = (
            select(Class.id)
            .join(Subject, and_(
                Class.department_id == Subject.department_id,
                Class.semester == Subject.semester
            ))
            .join(FacultySubject, Subject.id == FacultySubject.subject_id)
            .where(FacultySubject.faculty_id == user_id)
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

@router.put("/alerts/{alert_id}/status", response_model=EarlyWarningAlertResponse)
async def update_alert_status(
    alert_id: uuid.UUID,
    payload: AlertStatusUpdateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: Tuple[uuid.UUID, str] = Depends(get_current_user),
):
    """Faculty/Admin can update alert status."""
    user_id, role = current_user
    
    stmt = select(EarlyWarningAlert).where(EarlyWarningAlert.id == alert_id)
    result = await db.execute(stmt)
    alert = result.scalar_one_or_none()
    
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
        
    if payload.status == "RESOLVED":
        if alert.is_resolved:
            raise HTTPException(status_code=400, detail="Alert already resolved")
            
        if role == "FACULTY":
            # 1. Load student attached to alert
            student_stmt = select(Student.class_id).where(Student.id == alert.student_id)
            student_res = await db.execute(student_stmt)
            student_class_id = student_res.scalar_one_or_none()
            
            if not student_class_id:
                raise HTTPException(status_code=404, detail="Student not found")
                
            # 2. Determine classes accessible to authenticated faculty via subject assignments
            class_ids_subq = (
                select(Class.id)
                .join(Subject, and_(
                    Class.department_id == Subject.department_id,
                    Class.semester == Subject.semester
                ))
                .join(FacultySubject, Subject.id == FacultySubject.subject_id)
                .where(FacultySubject.faculty_id == user_id)
            ).distinct()
            faculty_classes_res = await db.execute(class_ids_subq)
            faculty_classes = [r[0] for r in faculty_classes_res.all()]
            
            # 3. Verify ownership
            if student_class_id not in faculty_classes:
                raise HTTPException(status_code=403, detail="Forbidden: Student is not in your assigned classes")

        elif role == "STUDENT":
            raise HTTPException(status_code=403, detail="Students cannot resolve alerts")

        alert.is_resolved = True
        from datetime import datetime, timezone
        alert.resolved_at = datetime.now(timezone.utc)
        alert.resolved_by = user_id
        if payload.notes:
            details = dict(alert.details) if alert.details else {}
            details["resolution_notes"] = payload.notes
            alert.details = details

        await db.commit()
        await db.refresh(alert)
    return alert

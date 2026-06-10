"""
APAS Backend — Notification Routes
"""
from typing import Tuple
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel

from app.api.auth.dependencies import require_student, require_faculty, require_admin, get_current_user
from app.db.session import get_db
from app.services.governance_service import GovernanceService

router = APIRouter(prefix="/notifications", tags=["Notifications"])


class NotificationResponse(BaseModel):
    id: UUID
    title: str
    message: str
    notification_type: str
    is_read: bool
    created_at: str

    @classmethod
    def from_orm(cls, obj):
        return cls(
            id=obj.id,
            title=obj.title,
            message=obj.message,
            notification_type=obj.notification_type,
            is_read=obj.is_read,
            created_at=obj.created_at.isoformat()
        )

class NotificationListResponse(BaseModel):
    data: list[NotificationResponse]

@router.get(
    "",
    response_model=NotificationListResponse,
    summary="Get Notifications"
)
async def get_notifications(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    user_id = current_user.id
    notifs = await GovernanceService.get_notifications(db, user_id, skip=skip, limit=limit)
    return NotificationListResponse(data=[NotificationResponse.from_orm(n) for n in notifs])

@router.post(
    "/read",
    summary="Mark all notifications as read"
)
async def mark_notifications_read(
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    user_id = current_user.id
    await GovernanceService.mark_notifications_read(db, user_id)
    return {"message": "All notifications marked as read"}


"""
APAS Backend — Notification Routes
"""
from uuid import UUID
from datetime import datetime

from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel
from typing import Optional, List

from app.api.auth.dependencies import get_current_user
from app.db.session import get_db
from app.services.notification_service import NotificationService

router = APIRouter(prefix="/notifications", tags=["Notifications"])


class NotificationResponse(BaseModel):
    id: UUID
    title: str
    message: str
    notification_type: str
    severity: str
    is_read: bool
    read_at: Optional[str]
    created_at: str
    expires_at: Optional[str]

    @classmethod
    def from_orm(cls, obj):
        return cls(
            id=obj.id,
            title=obj.title,
            message=obj.message,
            notification_type=obj.notification_type,
            severity=obj.severity,
            is_read=obj.read_at is not None,
            read_at=obj.read_at.isoformat() if obj.read_at else None,
            created_at=obj.created_at.isoformat() if obj.created_at else None,
            expires_at=obj.expires_at.isoformat() if obj.expires_at else None
        )

class NotificationListResponse(BaseModel):
    data: List[NotificationResponse]
    total: int
    unread_count: int

@router.get(
    "",
    response_model=NotificationListResponse,
    summary="Get Notifications"
)
async def get_notifications(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    type_filter: Optional[str] = Query(None),
    severity_filter: Optional[str] = Query(None),
    is_read: Optional[bool] = Query(None),
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    user_id = current_user[0] # Tuple (user_id, role)
    
    notifs, total = await NotificationService.get_notifications(
        db, 
        user_id=user_id, 
        skip=skip, 
        limit=limit,
        type_filter=type_filter,
        severity_filter=severity_filter,
        is_read=is_read
    )
    unread = await NotificationService.get_unread_count(db, user_id)
    
    return NotificationListResponse(
        data=[NotificationResponse.from_orm(n) for n in notifs],
        total=total,
        unread_count=unread
    )

@router.get(
    "/unread_count",
    summary="Get Unread Notification Count"
)
async def get_unread_count(
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    user_id = current_user[0]
    count = await NotificationService.get_unread_count(db, user_id)
    return {"unread_count": count}

@router.post(
    "/{notification_id}/read",
    summary="Mark notification as read"
)
async def mark_notification_read(
    notification_id: UUID,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    user_id = current_user[0]
    success = await NotificationService.mark_as_read(db, user_id, notification_id)
    if not success:
        raise HTTPException(status_code=404, detail="Notification not found or already read")
    await db.commit()
    return {"message": "Notification marked as read"}

@router.post(
    "/read_all",
    summary="Mark all notifications as read"
)
async def mark_all_notifications_read(
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    user_id = current_user[0]
    count = await NotificationService.mark_all_as_read(db, user_id)
    await db.commit()
    return {"message": f"{count} notifications marked as read", "count": count}

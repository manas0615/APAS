"""
APAS Backend — Governance Service

Handles operational audit logging and notification infrastructure.
"""
from typing import Optional
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update

from app.models.audit_log import AuditLog
from app.models.notification import Notification
from app.core.logging import get_logger

logger = get_logger("apas.services.governance")

class GovernanceService:

    @staticmethod
    async def log_audit(
        db: AsyncSession,
        action_type: str,
        actor_id: Optional[UUID] = None,
        actor_role: Optional[str] = None,
        entity_type: Optional[str] = None,
        entity_id: Optional[str] = None,
        details: Optional[dict] = None
    ) -> None:
        """
        Record an immutable audit log entry.
        """
        audit_entry = AuditLog(
            actor_id=actor_id,
            actor_role=actor_role,
            action_type=action_type,
            entity_type=entity_type,
            entity_id=entity_id,
            details=details or {}
        )
        db.add(audit_entry)
        await db.flush()

        logger.info(
            f"[AUDIT] {action_type} by {actor_role}:{actor_id} on {entity_type}:{entity_id}",
            extra={"audit_action": action_type, "actor": str(actor_id), "entity": entity_id}
        )

    @staticmethod
    async def send_notification(
        db: AsyncSession,
        user_id: UUID,
        title: str,
        message: str,
        notification_type: str = 'INFO'
    ) -> None:
        """
        Queue an in-app notification for a user.
        """
        notif = Notification(
            user_id=user_id,
            title=title,
            message=message,
            notification_type=notification_type
        )
        db.add(notif)
        await db.flush()

        logger.info(
            f"[NOTIFICATION] Sent to {user_id}: {title}",
            extra={"user_id": str(user_id), "type": notification_type}
        )

    @staticmethod
    async def get_notifications(db: AsyncSession, user_id: UUID, skip: int = 0, limit: int = 50):
        """
        Retrieve notifications for a user.
        """
        query = (
            select(Notification)
            .where(Notification.user_id == user_id)
            .order_by(Notification.created_at.desc())
            .offset(skip)
            .limit(limit)
        )
        result = await db.execute(query)
        return result.scalars().all()

    @staticmethod
    async def mark_notifications_read(db: AsyncSession, user_id: UUID):
        """
        Mark all unread notifications as read for a user.
        """
        stmt = (
            update(Notification)
            .where(Notification.user_id == user_id, Notification.is_read == False)
            .values(is_read=True)
        )
        await db.execute(stmt)
        await db.flush()


import uuid
from datetime import datetime, timezone
import hashlib

from sqlalchemy import desc, select, update, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import IntegrityError

from app.models.notification import Notification, NotificationQueue

class NotificationService:

    @staticmethod
    async def create_notification(
        db: AsyncSession,
        user_id: uuid.UUID,
        title: str,
        message: str,
        notification_type: str = 'INFO',
        severity: str = 'INFO',
        expires_at: datetime | None = None,
        deduplication_key: str | None = None,
    ) -> Notification | None:
        """
        Creates a synchronous in-app notification.
        If deduplication_key is provided, prevents identical notifications within the same day.
        """
        dedup_hash = None
        if deduplication_key:
            # Create a daily hash for this specific notification key
            today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")
            raw_hash = f"{user_id}_{deduplication_key}_{today_str}"
            dedup_hash = hashlib.sha256(raw_hash.encode()).hexdigest()
            
            # Check if exists
            existing = await db.execute(select(Notification).where(Notification.deduplication_hash == dedup_hash))
            if existing.scalar_one_or_none():
                return None  # Skip duplicate

        new_notif = Notification(
            user_id=user_id,
            title=title,
            message=message,
            notification_type=notification_type,
            severity=severity,
            expires_at=expires_at,
            deduplication_hash=dedup_hash
        )
        db.add(new_notif)
        await db.flush()  # Get the ID

        # Create Queue entry (immediately completed for Sprint 4 IN_APP requirement)
        queue_entry = NotificationQueue(
            notification_id=new_notif.id,
            delivery_channel="IN_APP",
            status="COMPLETED",
            attempts=1
        )
        db.add(queue_entry)
        
        return new_notif

    @staticmethod
    async def get_notifications(
        db: AsyncSession,
        user_id: uuid.UUID | None = None,
        skip: int = 0,
        limit: int = 50,
        type_filter: str | None = None,
        severity_filter: str | None = None,
        is_read: bool | None = None,
        date_from: datetime | None = None
    ) -> tuple[list[Notification], int]:
        now = datetime.now(timezone.utc)
        
        query = select(Notification).where(
            (Notification.expires_at == None) | (Notification.expires_at > now)
        )
        count_query = select(func.count(Notification.id)).where(
            (Notification.expires_at == None) | (Notification.expires_at > now)
        )

        if user_id:
            query = query.where(Notification.user_id == user_id)
            count_query = count_query.where(Notification.user_id == user_id)
            
        if type_filter:
            query = query.where(Notification.notification_type == type_filter)
            count_query = count_query.where(Notification.notification_type == type_filter)
            
        if severity_filter:
            query = query.where(Notification.severity == severity_filter)
            count_query = count_query.where(Notification.severity == severity_filter)
            
        if is_read is not None:
            if is_read:
                query = query.where(Notification.read_at != None)
                count_query = count_query.where(Notification.read_at != None)
            else:
                query = query.where(Notification.read_at == None)
                count_query = count_query.where(Notification.read_at == None)
                
        if date_from:
            query = query.where(Notification.created_at >= date_from)
            count_query = count_query.where(Notification.created_at >= date_from)

        total = await db.scalar(count_query) or 0
        query = query.order_by(desc(Notification.created_at)).offset(skip).limit(limit)
        
        result = await db.execute(query)
        items = result.scalars().all()
        return list(items), total

    @staticmethod
    async def get_unread_count(db: AsyncSession, user_id: uuid.UUID) -> int:
        now = datetime.now(timezone.utc)
        query = select(func.count(Notification.id)).where(
            Notification.user_id == user_id,
            Notification.read_at == None,
            ((Notification.expires_at == None) | (Notification.expires_at > now))
        )
        count = await db.scalar(query)
        return count or 0

    @staticmethod
    async def mark_as_read(db: AsyncSession, user_id: uuid.UUID, notification_id: uuid.UUID) -> bool:
        stmt = (
            update(Notification)
            .where(Notification.id == notification_id, Notification.user_id == user_id, Notification.read_at == None)
            .values(read_at=datetime.now(timezone.utc))
        )
        res = await db.execute(stmt)
        return res.rowcount > 0

    @staticmethod
    async def mark_all_as_read(db: AsyncSession, user_id: uuid.UUID) -> int:
        stmt = (
            update(Notification)
            .where(Notification.user_id == user_id, Notification.read_at == None)
            .values(read_at=datetime.now(timezone.utc))
        )
        res = await db.execute(stmt)
        return res.rowcount

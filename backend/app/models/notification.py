from datetime import datetime, timezone
import uuid

from sqlalchemy import Column, String, DateTime, Boolean, Text, ForeignKey, Integer
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.db.engine import Base

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    message = Column(Text, nullable=False)
    notification_type = Column(String(50), nullable=False, default='INFO')  # EARLY_WARNING, FRAUD_ALERT, etc
    severity = Column(String(20), nullable=False, default='INFO')  # INFO, WARNING, CRITICAL
    
    # Tracking & Deduplication
    read_at = Column(DateTime(timezone=True), nullable=True)
    expires_at = Column(DateTime(timezone=True), nullable=True)
    deduplication_hash = Column(String(256), nullable=True, unique=True)
    
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), index=True)
    
    # Relationships
    queue_entries = relationship("NotificationQueue", back_populates="notification", cascade="all, delete-orphan")


class NotificationQueue(Base):
    __tablename__ = "notification_queue"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    notification_id = Column(UUID(as_uuid=True), ForeignKey("notifications.id", ondelete="CASCADE"), nullable=False)
    delivery_channel = Column(String(50), nullable=False, default="IN_APP")
    status = Column(String(50), nullable=False, default="COMPLETED") # PENDING, PROCESSING, COMPLETED, FAILED
    attempts = Column(Integer, default=0)
    error_message = Column(Text, nullable=True)
    
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    processed_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    
    # Relationships
    notification = relationship("Notification", back_populates="queue_entries")

"""
APAS Backend — Fraud Log Model

Logs all suspicious or invalid attendance attempts for audit.
"""

import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import DateTime, ForeignKey, String, Text, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.engine import Base
from app.models.base import UUIDPrimaryKeyMixin


class FraudLog(Base, UUIDPrimaryKeyMixin):
    """Audit log entry for suspicious attendance attempts."""

    __tablename__ = "fraud_logs"

    student_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("students.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    session_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("attendance_sessions.id", ondelete="SET NULL"),
        nullable=True,
    )
    fraud_type: Mapped[str] = mapped_column(
        String(50), nullable=False, index=True
    )  # DUPLICATE_ATTEMPT | EXPIRED_TOKEN | INVALID_SESSION | DEVICE_MISMATCH | GEOFENCE_VIOLATION | INVALID_METHOD
    description: Mapped[str] = mapped_column(Text, nullable=False)
    device_uuid: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    ip_address: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    
    # Telemetry
    distance_meters: Mapped[Optional[float]] = mapped_column(nullable=True)
    accuracy_meters: Mapped[Optional[float]] = mapped_column(nullable=True)
    validation_mode: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    
    logged_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
        index=True,
    )

    def __repr__(self) -> str:
        return f"<FraudLog type={self.fraud_type} student={self.student_id}>"

"""
APAS Backend — Attendance Record Model

Stores individual student attendance marks.
One record per student per session (duplicate prevention via unique constraint).
"""

import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, String, UniqueConstraint, func, Enum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.engine import Base
from app.models.base import TimestampMixin, UUIDPrimaryKeyMixin


class AttendanceRecord(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Individual student attendance mark within a session."""

    __tablename__ = "attendance_records"
    __table_args__ = (
        UniqueConstraint(
            "session_id", "student_id",
            name="uq_attendance_session_student"
        ),
    )

    session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("attendance_sessions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    student_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("students.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Attendance metadata
    attendance_method: Mapped[str] = mapped_column(
        String(20), nullable=False  # BLE | QR
    )
    device_uuid: Mapped[str] = mapped_column(String(255), nullable=False)
    marked_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
        index=True,
    )
    status: Mapped[str] = mapped_column(
        Enum('ON_TIME', 'LATE', name='attendance_status'),
        default='ON_TIME',
        nullable=False
    )

    # Location at time of marking
    latitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    longitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    accuracy: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    distance_from_classroom: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    inside_geofence: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)
    validation_mode: Mapped[Optional[str]] = mapped_column(
        Enum('POLYGON', 'FALLBACK_CIRCLE', 'LEGACY_CIRCLE', name='validation_mode'),
        nullable=True
    )
    is_mock_location: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)

    # Token used for validation
    token_used: Mapped[str] = mapped_column(String(255), nullable=False)

    # Relationships
    session = relationship("AttendanceSession", back_populates="records")

    def __repr__(self) -> str:
        return f"<AttendanceRecord student={self.student_id} session={self.session_id}>"

"""
APAS Backend — Attendance Session Model

Stores faculty-created attendance sessions.
Each session generates rotating tokens that students use to mark attendance.
"""

import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.engine import Base
from app.models.base import TimestampMixin, UUIDPrimaryKeyMixin


class AttendanceSession(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Faculty-created attendance session."""

    __tablename__ = "attendance_sessions"

    faculty_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("faculty.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    subject_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("subjects.id"), nullable=True
    )
    subject_name: Mapped[str] = mapped_column(String(255), nullable=False)
    class_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("classes.id"), nullable=True
    )
    department_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("departments.id"), nullable=True
    )
    classroom: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    semester: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    division: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    lecture_type: Mapped[str] = mapped_column(String(50), default='LECTURE', nullable=False)

    # Session lifecycle
    is_active: Mapped[bool] = mapped_column(
        Boolean, default=True, nullable=False
    )
    is_locked: Mapped[bool] = mapped_column(
        Boolean, default=False, nullable=False
    )
    is_broadcasting: Mapped[bool] = mapped_column(
        Boolean, default=False, nullable=False
    )
    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
        index=True,
    )
    expires_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    ended_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    # Current rotating token
    current_token: Mapped[Optional[str]] = mapped_column(
        String(255), nullable=True
    )
    token_generated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    # Geofence center (faculty location when session started)
    latitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    longitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    geofence_radius_meters: Mapped[int] = mapped_column(
        Integer, default=100, nullable=False
    )

    # Polygon Boundaries
    front_left_latitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    front_left_longitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)

    front_right_latitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    front_right_longitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)

    back_left_latitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    back_left_longitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)

    back_right_latitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    back_right_longitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)

    # Allowed attendance methods
    allowed_methods: Mapped[str] = mapped_column(
        String(50), default="BLE,QR", nullable=False
    )

    # Relationships
    records = relationship("AttendanceRecord", back_populates="session", lazy="selectin")
    department = relationship("Department", lazy="joined")
    class_ = relationship("Class", lazy="joined")
    subject = relationship("Subject", lazy="joined")
    faculty = relationship("Faculty", lazy="joined")

    @property
    def department_name(self) -> Optional[str]:
        return self.department.name if self.department else None

    @property
    def academic_year(self) -> Optional[str]:
        return self.class_.academic_year if self.class_ else None

    @property
    def faculty_name(self) -> str:
        return self.faculty.full_name if self.faculty else "Unknown"

    def __repr__(self) -> str:
        return f"<AttendanceSession subject={self.subject_name} active={self.is_active}>"

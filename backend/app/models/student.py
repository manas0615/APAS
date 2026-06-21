"""
APAS Backend — Student Model

Stores student accounts per the database_schema.md specification.
"""

import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.engine import Base
from app.models.base import TimestampMixin, UUIDPrimaryKeyMixin


class Student(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Student user account."""

    __tablename__ = "students"

    prn: Mapped[str] = mapped_column(
        String(50), unique=True, nullable=False, index=True
    )
    roll_number: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    email: Mapped[Optional[str]] = mapped_column(
        String(255), unique=True, nullable=True
    )
    password_hash: Mapped[str] = mapped_column(Text, nullable=False)
    department_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("departments.id"), nullable=True
    )
    class_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("classes.id"), nullable=True
    )
    legacy_semester: Mapped[int] = mapped_column("semester", Integer, nullable=False, default=1)
    phone_number: Mapped[Optional[str]] = mapped_column(
        String(20), nullable=True
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean, default=True, nullable=False
    )
    failed_login_attempts: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    locked_until: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    force_password_change: Mapped[bool] = mapped_column(Boolean, server_default="false", default=True, nullable=False)
    token_version: Mapped[int] = mapped_column(Integer, server_default="1", default=1, nullable=False)

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    # Relationships
    devices = relationship("DeviceRegistry", back_populates="student", lazy="selectin")
    class_ = relationship("Class", lazy="joined")
    enrollments = relationship("StudentEnrollment", back_populates="student", cascade="all, delete-orphan", lazy="selectin")

    @property
    def semester(self) -> int:
        return self.legacy_semester

    def __repr__(self) -> str:
        return f"<Student prn={self.prn} name={self.full_name}>"

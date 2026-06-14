"""
APAS Backend — Faculty Model

Stores faculty accounts per the database_schema.md specification.
"""

import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.engine import Base
from app.models.base import TimestampMixin, UUIDPrimaryKeyMixin


class Faculty(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Faculty user account."""

    __tablename__ = "faculty"

    faculty_code: Mapped[str] = mapped_column(
        String(50), unique=True, nullable=False, index=True
    )
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    email: Mapped[Optional[str]] = mapped_column(
        String(255), unique=True, nullable=True
    )
    password_hash: Mapped[str] = mapped_column(Text, nullable=False)
    department_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("departments.id"), nullable=True
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean, default=True, nullable=False
    )
    token_version: Mapped[int] = mapped_column(Integer, server_default="1", default=1, nullable=False)
    failed_login_attempts: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    locked_until: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    force_password_change: Mapped[bool] = mapped_column(Boolean, server_default="false", default=True, nullable=False)


    def __repr__(self) -> str:
        return f"<Faculty code={self.faculty_code} name={self.full_name}>"

"""
APAS Backend — Faculty Subject Assignment
"""

import uuid
from datetime import datetime
from sqlalchemy import DateTime, ForeignKey, func, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.engine import Base
from app.models.base import UUIDPrimaryKeyMixin


class FacultySubject(Base, UUIDPrimaryKeyMixin):
    """Mapping between Faculty and Subjects they are authorized to teach."""

    __tablename__ = "faculty_subjects"
    __table_args__ = (
        UniqueConstraint("faculty_id", "subject_id", name="uq_faculty_subject"),
    )

    faculty_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("faculty.id", ondelete="CASCADE"), nullable=False, index=True
    )
    subject_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False, index=True
    )
    assigned_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    faculty = relationship("Faculty", lazy="selectin")
    subject = relationship("Subject", lazy="joined")

    def __repr__(self) -> str:
        return f"<FacultySubject faculty={self.faculty_id} subject={self.subject_id}>"

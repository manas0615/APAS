"""
APAS Backend — Student Enrollment Model
"""

import enum
import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, Integer, String, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.engine import Base
from app.models.base import TimestampMixin, UUIDPrimaryKeyMixin


class EnrollmentType(str, enum.Enum):
    REGULAR = "REGULAR"
    ELECTIVE = "ELECTIVE"
    OPEN_ELECTIVE = "OPEN_ELECTIVE"
    HONORS = "HONORS"
    MINOR = "MINOR"
    BACKLOG = "BACKLOG"
    REPEATER = "REPEATER"

class StudentEnrollment(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Student to Subject Enrollment mapping."""

    __tablename__ = "student_enrollments"

    student_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    subject_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False, index=True)
    
    enrollment_type: Mapped[EnrollmentType] = mapped_column(Enum(EnrollmentType, name="enrollmenttype_enum", create_type=False), server_default="REGULAR", default=EnrollmentType.REGULAR, nullable=False)
    
    academic_year: Mapped[str] = mapped_column(String(20), nullable=False)
    semester_at_enrollment: Mapped[int] = mapped_column(Integer, nullable=False)
    
    enrolled_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    
    assigned_by: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), nullable=True)
    assigned_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    
    deactivated_by: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), nullable=True)
    deactivated_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    __table_args__ = (
        UniqueConstraint("student_id", "subject_id", "academic_year", "semester_at_enrollment", name="uq_student_subject_enrollment"),
    )

    student = relationship("Student", back_populates="enrollments", lazy="selectin")
    subject = relationship("Subject", lazy="joined")

    def __repr__(self) -> str:
        return f"<StudentEnrollment student_id={self.student_id} subject_id={self.subject_id} active={self.is_active}>"

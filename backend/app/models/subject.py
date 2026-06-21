"""
APAS Backend — Subject Model
"""

import uuid
import enum
from sqlalchemy import Boolean, ForeignKey, Integer, String, Enum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.engine import Base
from app.models.base import TimestampMixin, UUIDPrimaryKeyMixin


class SubjectType(str, enum.Enum):
    CORE = "CORE"
    ELECTIVE = "ELECTIVE"
    OPEN_ELECTIVE = "OPEN_ELECTIVE"
    HONORS = "HONORS"
    MINOR = "MINOR"

class Subject(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Academic subject defined by a department."""

    __tablename__ = "subjects"

    subject_code: Mapped[str] = mapped_column(String(50), nullable=False, unique=True, index=True)
    subject_name: Mapped[str] = mapped_column(String(255), nullable=False)
    department_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("departments.id"), nullable=False
    )
    semester: Mapped[int] = mapped_column(Integer, nullable=True)
    credits: Mapped[int] = mapped_column(Integer, nullable=True)
    subject_type: Mapped[SubjectType] = mapped_column(Enum(SubjectType, name="subjecttype_enum", create_type=False), server_default="CORE", default=SubjectType.CORE, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    department = relationship("Department", lazy="joined")

    def __repr__(self) -> str:
        return f"<Subject code={self.subject_code} name={self.subject_name}>"

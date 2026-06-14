"""
APAS Backend — Class Model

Stores class/division definitions per the database_schema.md specification.
"""

import uuid

from sqlalchemy import ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.engine import Base
from app.models.base import TimestampMixin, UUIDPrimaryKeyMixin


class Class(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Class/division within a department and semester."""

    __tablename__ = "classes"

    __table_args__ = (
        UniqueConstraint(
            "department_id", "semester", "division", "academic_year",
            name="uq_class_department_semester_division_year"
        ),
    )

    department_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("departments.id"), nullable=False
    )
    semester: Mapped[int] = mapped_column(Integer, nullable=False)
    division: Mapped[str] = mapped_column(String(50), nullable=False)
    academic_year: Mapped[str] = mapped_column(String(20), nullable=False)

    def __repr__(self) -> str:
        return f"<Class sem={self.semester} div={self.division} year={self.academic_year}>"

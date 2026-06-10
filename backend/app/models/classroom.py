"""
APAS Backend — Classroom Model

Stores physical classroom locations and geofence geometries.
"""

import uuid

from sqlalchemy import Float, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.engine import Base
from app.models.base import TimestampMixin, UUIDPrimaryKeyMixin


class Classroom(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Physical classroom mapping to GPS coordinates."""

    __tablename__ = "classrooms"

    name: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    
    # Geofence Anchor
    center_latitude: Mapped[float] = mapped_column(Float, nullable=False)
    center_longitude: Mapped[float] = mapped_column(Float, nullable=False)
    radius_meters: Mapped[int] = mapped_column(Integer, nullable=False, default=25)

    # Future Polygon Boundaries
    front_left_latitude: Mapped[float] = mapped_column(Float, nullable=True)
    front_left_longitude: Mapped[float] = mapped_column(Float, nullable=True)

    front_right_latitude: Mapped[float] = mapped_column(Float, nullable=True)
    front_right_longitude: Mapped[float] = mapped_column(Float, nullable=True)

    back_left_latitude: Mapped[float] = mapped_column(Float, nullable=True)
    back_left_longitude: Mapped[float] = mapped_column(Float, nullable=True)

    back_right_latitude: Mapped[float] = mapped_column(Float, nullable=True)
    back_right_longitude: Mapped[float] = mapped_column(Float, nullable=True)

    def __repr__(self) -> str:
        return f"<Classroom name={self.name} radius={self.radius_meters}m>"

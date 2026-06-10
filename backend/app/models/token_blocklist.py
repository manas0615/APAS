"""
APAS Backend — Token Blocklist Model

Stores revoked JWTs until they naturally expire.
"""

import uuid
from datetime import datetime

from sqlalchemy import DateTime, String, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.engine import Base
from app.models.base import UUIDPrimaryKeyMixin


class TokenBlocklist(Base, UUIDPrimaryKeyMixin):
    """Stores the JTI of revoked tokens."""

    __tablename__ = "token_blocklist"

    jti: Mapped[str] = mapped_column(String(36), nullable=False, unique=True, index=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    def __repr__(self) -> str:
        return f"<TokenBlocklist jti={self.jti}>"

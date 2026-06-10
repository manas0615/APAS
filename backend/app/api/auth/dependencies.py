"""
APAS Backend — Auth Dependencies

FastAPI dependencies for JWT-protected routes:
  - get_current_user:    extracts and validates JWT, returns (user_id, role)
  - require_student:     restricts to STUDENT role
  - require_faculty:     restricts to FACULTY role
  - require_admin:       restricts to ADMIN role
  - require_roles:       restricts to a set of allowed roles

Usage:
    @router.get("/protected")
    async def protected_endpoint(
        current_user: tuple = Depends(get_current_user),
    ):
        user_id, role = current_user
        ...

    @router.post("/faculty-only")
    async def faculty_endpoint(
        current_user: tuple = Depends(require_faculty),
    ):
        ...
"""

from typing import Tuple
from uuid import UUID

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError

from app.core.exceptions import (
    InsufficientPermissionsError,
    InvalidTokenError,
    TokenExpiredError,
)
from app.core.security import decode_access_token

# HTTP Bearer scheme — extracts token from "Authorization: Bearer <token>"
bearer_scheme = HTTPBearer(auto_error=False)


from app.db.session import get_db
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.token_blocklist import TokenBlocklist

async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> Tuple[UUID, str]:
    """
    Extract and validate the JWT access token from the Authorization header.

    Returns:
        Tuple of (user_id: UUID, role: str)

    Raises:
        InvalidTokenError: if no token provided or token is malformed
        TokenExpiredError: if the token has expired
    """
    if credentials is None:
        raise InvalidTokenError(message="Authentication required")

    token = credentials.credentials

    try:
        payload = decode_access_token(token)
    except JWTError as e:
        error_msg = str(e).lower()
        if "expired" in error_msg:
            raise TokenExpiredError()
        raise InvalidTokenError()

    user_id_str = payload.get("sub")
    role = payload.get("role")
    jti = payload.get("jti")

    if not user_id_str or not role or not jti:
        raise InvalidTokenError()

    try:
        user_id = UUID(user_id_str)
    except ValueError:
        raise InvalidTokenError()

    # Blocklist Check
    blocked = await db.scalar(select(TokenBlocklist.id).where(TokenBlocklist.jti == jti).limit(1))
    if blocked:
        raise InvalidTokenError(message="Token has been revoked")

    return user_id, role


# ── Role-based guards ─────────────────────────────────

def require_roles(*allowed_roles: str):
    """
    Factory that creates a dependency restricting access to specific roles.

    Usage:
        @router.get("/admin-or-faculty")
        async def endpoint(
            current_user: tuple = Depends(require_roles("ADMIN", "FACULTY")),
        ):
            ...
    """

    async def _role_checker(
        current_user: Tuple[UUID, str] = Depends(get_current_user),
    ) -> Tuple[UUID, str]:
        user_id, role = current_user
        if role not in allowed_roles:
            raise InsufficientPermissionsError()
        return current_user

    return _role_checker


async def require_student(
    current_user: Tuple[UUID, str] = Depends(get_current_user),
) -> Tuple[UUID, str]:
    """Restrict endpoint to STUDENT role only."""
    user_id, role = current_user
    if role != "STUDENT":
        raise InsufficientPermissionsError()
    return current_user


async def require_faculty(
    current_user: Tuple[UUID, str] = Depends(get_current_user),
) -> Tuple[UUID, str]:
    """Restrict endpoint to FACULTY role only."""
    user_id, role = current_user
    if role != "FACULTY":
        raise InsufficientPermissionsError()
    return current_user


async def require_admin(
    current_user: Tuple[UUID, str] = Depends(get_current_user),
) -> Tuple[UUID, str]:
    """Restrict endpoint to ADMIN role only."""
    user_id, role = current_user
    if role != "ADMIN":
        raise InsufficientPermissionsError()
    return current_user

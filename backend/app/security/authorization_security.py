from typing import Tuple
from uuid import UUID

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError

from app.core.exceptions import (
    InsufficientPermissionsError,
    InvalidTokenError,
    TokenExpiredError,
)
from app.security.jwt_security import decode_access_token

bearer_scheme = HTTPBearer(auto_error=False)

from app.db.session import get_db
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.token_blocklist import TokenBlocklist

async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> Tuple[UUID, str]:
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

    blocked = await db.scalar(select(TokenBlocklist.id).where(TokenBlocklist.jti == jti).limit(1))
    if blocked:
        raise InvalidTokenError(message="Token has been revoked")

    token_version = payload.get("token_version", 1)
    
    # We must fetch the actual user's token_version
    from app.models.student import Student
    from app.models.faculty import Faculty
    from app.models.admin import Admin
    
    if role == "STUDENT":
        user_version = await db.scalar(select(Student.token_version).where(Student.id == user_id))
    elif role == "FACULTY":
        user_version = await db.scalar(select(Faculty.token_version).where(Faculty.id == user_id))
    elif role == "ADMIN":
        user_version = await db.scalar(select(Admin.token_version).where(Admin.id == user_id))
    else:
        raise InvalidTokenError()
        
    if user_version is None or token_version != user_version:
        raise InvalidTokenError(message="Token version mismatch")

    return user_id, role

def require_roles(*allowed_roles: str):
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
    user_id, role = current_user
    if role != "STUDENT":
        raise InsufficientPermissionsError()
    return current_user

async def require_faculty(
    current_user: Tuple[UUID, str] = Depends(get_current_user),
) -> Tuple[UUID, str]:
    user_id, role = current_user
    if role != "FACULTY":
        raise InsufficientPermissionsError()
    return current_user

async def require_admin(
    current_user: Tuple[UUID, str] = Depends(get_current_user),
) -> Tuple[UUID, str]:
    user_id, role = current_user
    if role != "ADMIN":
        raise InsufficientPermissionsError()
    return current_user

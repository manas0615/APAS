from datetime import datetime, timezone
from uuid import UUID
from jose import JWTError
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import InvalidTokenError, TokenExpiredError, UserNotFoundError, AccountDisabledError
from app.core.logging import get_logger
from app.core.security import create_access_token, create_refresh_token, decode_refresh_token
from app.models.token_blocklist import TokenBlocklist
from app.models.student import Student
from app.models.faculty import Faculty
from app.models.admin import Admin
from app.schemas.auth import RefreshData

logger = get_logger("apas.services.auth.token")

class TokenService:
    @staticmethod
    async def refresh_access_token(db: AsyncSession, refresh_token_str: str) -> RefreshData:
        try:
            payload = decode_refresh_token(refresh_token_str)
        except JWTError as e:
            error_msg = str(e).lower()
            if "expired" in error_msg:
                raise TokenExpiredError(message="Refresh token has expired")
            raise InvalidTokenError(message="Invalid refresh token")

        jti = payload.get("jti")
        if not jti:
            raise InvalidTokenError(message="Missing JTI in refresh token")

        result = await db.execute(select(TokenBlocklist).where(TokenBlocklist.jti == jti))
        if result.scalar_one_or_none() is not None:
            raise InvalidTokenError(message="Refresh token has been revoked")

        user_id = payload.get("sub")
        role = payload.get("role")

        if not user_id or not role:
            raise InvalidTokenError()

        if role == "STUDENT":
            user = (await db.execute(select(Student).where(Student.id == UUID(user_id)))).scalar_one_or_none()
        elif role == "FACULTY":
            user = (await db.execute(select(Faculty).where(Faculty.id == UUID(user_id)))).scalar_one_or_none()
        elif role == "ADMIN":
            user = (await db.execute(select(Admin).where(Admin.id == UUID(user_id)))).scalar_one_or_none()
        else:
            raise InvalidTokenError(message="Unknown role in token")

        if user is None:
            raise UserNotFoundError()

        if not user.is_active:
            raise AccountDisabledError()

        token_version = payload.get("token_version", 1)
        if token_version != user.token_version:
            raise InvalidTokenError(message="Token version mismatch")

        exp = payload.get("exp")
        if exp:
            expires_at = datetime.fromtimestamp(exp, tz=timezone.utc)
            db.add(TokenBlocklist(jti=jti, expires_at=expires_at))
            await db.flush()

        new_access_token = create_access_token(user_id=UUID(user_id), role=role, token_version=user.token_version)
        new_refresh_token = create_refresh_token(user_id=UUID(user_id), role=role, token_version=user.token_version)

        logger.info("Token refreshed", extra={"user_id": user_id, "role": role})
        return RefreshData(access_token=new_access_token, refresh_token=new_refresh_token)

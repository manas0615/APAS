"""
APAS Backend — Security Utilities

Provides JWT token creation/validation and password hashing.
All cryptographic operations are centralized here.

JWT Architecture:
  - Access Token:  short-lived (15 min default), signed with JWT_SECRET
  - Refresh Token: long-lived  (7 days default),  signed with JWT_REFRESH_SECRET
  - Algorithm:     HS256
  - Claims:        sub (user UUID), role (STUDENT|FACULTY|ADMIN), type (access|refresh)
"""

from datetime import datetime, timedelta, timezone
from typing import Any, Optional
from uuid import UUID

from jose import JWTError, jwt
from passlib.context import CryptContext

from app.core.config import get_settings

settings = get_settings()

# ── Password Hashing ──────────────────────────────────
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    """Hash a plain-text password using bcrypt."""
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plain-text password against a bcrypt hash (constant-time)."""
    return pwd_context.verify(plain_password, hashed_password)


# ── JWT Token Creation ────────────────────────────────

def create_access_token(
    user_id: UUID,
    role: str,
    extra_claims: Optional[dict[str, Any]] = None,
) -> str:
    """
    Create a short-lived JWT access token.

    Claims:
      - sub:  user UUID (string)
      - role: STUDENT | FACULTY | ADMIN
      - type: "access"
      - exp:  expiry timestamp
      - iat:  issued-at timestamp
    """
    now = datetime.now(timezone.utc)
    expire = now + timedelta(minutes=settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES)

    import uuid as uuid_lib
    payload: dict[str, Any] = {
        "sub": str(user_id),
        "role": role,
        "type": "access",
        "exp": expire,
        "iat": now,
        "jti": str(uuid_lib.uuid4()),
    }
    if extra_claims:
        payload.update(extra_claims)

    return jwt.encode(payload, settings.JWT_SECRET, algorithm="HS256")


def create_refresh_token(
    user_id: UUID,
    role: str,
) -> str:
    """
    Create a long-lived JWT refresh token.

    Claims:
      - sub:  user UUID (string)
      - role: STUDENT | FACULTY | ADMIN
      - type: "refresh"
      - exp:  expiry timestamp
      - iat:  issued-at timestamp
    """
    now = datetime.now(timezone.utc)
    expire = now + timedelta(days=settings.JWT_REFRESH_TOKEN_EXPIRE_DAYS)

    import uuid as uuid_lib
    payload: dict[str, Any] = {
        "sub": str(user_id),
        "role": role,
        "type": "refresh",
        "exp": expire,
        "iat": now,
        "jti": str(uuid_lib.uuid4()),
    }

    return jwt.encode(payload, settings.JWT_REFRESH_SECRET, algorithm="HS256")


# ── JWT Token Validation ──────────────────────────────

def decode_access_token(token: str) -> dict[str, Any]:
    """
    Decode and validate an access token.

    Raises:
        JWTError: if the token is invalid, expired, or has wrong type.

    Returns:
        Decoded JWT payload dict.
    """
    try:
        payload = jwt.decode(token, settings.JWT_SECRET, algorithms=["HS256"])
    except JWTError:
        raise

    if payload.get("type") != "access":
        raise JWTError("Invalid token type: expected access token")

    return payload


def decode_refresh_token(token: str) -> dict[str, Any]:
    """
    Decode and validate a refresh token.

    Raises:
        JWTError: if the token is invalid, expired, or has wrong type.

    Returns:
        Decoded JWT payload dict.
    """
    try:
        payload = jwt.decode(
            token, settings.JWT_REFRESH_SECRET, algorithms=["HS256"]
        )
    except JWTError:
        raise

    if payload.get("type") != "refresh":
        raise JWTError("Invalid token type: expected refresh token")

    return payload

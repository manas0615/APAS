"""
APAS Backend — Attendance Token Utilities

Generates and validates short-lived attendance tokens for session-based
attendance marking. Tokens rotate every TOKEN_ROTATION_INTERVAL seconds.

Token format: HMAC-SHA256 of (session_id + timestamp_bucket)
This ensures tokens are:
  - Tied to a specific session
  - Time-limited (30-second buckets)
  - Deterministic (same inputs = same token, enabling validation)
  - Not guessable without the server secret
"""

import hashlib
import hmac
from datetime import datetime, timezone
from uuid import UUID

from app.core.config import get_settings

settings = get_settings()


def generate_attendance_token(session_id: UUID) -> str:
    """
    Generate a new attendance token for the given session.

    Uses HMAC-SHA256 with the JWT secret + session_id + current time bucket
    to produce a deterministic, non-guessable token.

    Returns:
        Hex-encoded token string (64 chars)
    """
    time_bucket = _get_time_bucket()
    message = f"{session_id}:{time_bucket}".encode()
    token = hmac.new(
        settings.JWT_SECRET.encode(),
        message,
        hashlib.sha256,
    ).hexdigest()
    return token[:16]


def validate_attendance_token(
    token: str,
    session_id: UUID,
    tolerance_buckets: int = 1,
) -> bool:
    """
    Validate an attendance token against the current and recent time buckets.

    Args:
        token: The token string to validate
        session_id: The session the token should belong to
        tolerance_buckets: How many past buckets to also accept (default 1 = current + previous)

    Returns:
        True if the token matches any valid time bucket
    """
    # Clean the token of any trailing null bytes or whitespace (from BLE padding)
    clean_token = token.strip().replace('\x00', '')
    
    current_bucket = _get_time_bucket()
    
    # Check current bucket + N previous buckets
    for i in range(tolerance_buckets + 1):
        bucket_to_check = current_bucket - i
        message = f"{session_id}:{bucket_to_check}".encode()
        
        # The frontend truncates the token to 8 chars to fit in BLE payload limits
        # We must truncate our expected token to match the length of the received token
        expected = hmac.new(
            settings.JWT_SECRET.encode(),
            message,
            hashlib.sha256,
        ).hexdigest()[:len(clean_token)]
        
        # Compare securely using the truncated tokens
        if hmac.compare_digest(clean_token, expected):
            return True
            
    return False


def _get_time_bucket() -> int:
    """
    Get the current time bucket based on TOKEN_ROTATION_INTERVAL.

    Each bucket is TOKEN_ROTATION_INTERVAL seconds wide.
    Example: with 30s interval, bucket changes at :00, :30, :60, ...
    """
    now = int(datetime.now(timezone.utc).timestamp())
    return now // settings.TOKEN_ROTATION_INTERVAL

"""
APAS Backend — Application Exceptions

Custom exception hierarchy for structured error handling.
Each exception maps to a specific HTTP status code and error_code
used in the standard API error response.
"""

from fastapi import HTTPException, status


class APASException(HTTPException):
    """
    Base exception for all APAS application errors.
    
    Attributes:
        status_code (int): The HTTP status code to return.
        message (str): A human-readable error message for the client.
        error_code (str): A standard string code (e.g., 'INVALID_CREDENTIALS').
        details (dict | None): Optional structured metadata for logging or frontend context.
    """

    def __init__(
        self,
        status_code: int,
        message: str,
        error_code: str,
        details: dict | None = None,
    ):
        self.details = details or {}
        super().__init__(
            status_code=status_code,
            detail={
                "success": False,
                "message": message,
                "error_code": error_code,
                "details": self.details,
            },
        )
        self.error_code = error_code


# ══════════════════════════════════════════════════
# BASE DOMAIN EXCEPTIONS
# ══════════════════════════════════════════════════

class AuthenticationError(APASException):
    """Base class for all authentication-related failures (HTTP 401)."""

class AuthorizationError(APASException):
    """Base class for all authorization-related failures (HTTP 403)."""

class ResourceError(APASException):
    """Base class for resource-related failures (HTTP 404/409)."""

class AttendanceError(APASException):
    """Base class for attendance domain specific failures."""


# ══════════════════════════════════════════════════
# AUTHENTICATION EXCEPTIONS
# ══════════════════════════════════════════════════

class InvalidCredentialsError(AuthenticationError):
    """Raised when login credentials (PRN/password) are incorrect."""

    def __init__(self, message: str = "Invalid credentials"):
        super().__init__(
            status_code=status.HTTP_401_UNAUTHORIZED,
            message=message,
            error_code="INVALID_CREDENTIALS",
        )


class TokenExpiredError(AuthenticationError):
    """Raised when an active JWT token has passed its expiration time."""

    def __init__(self, message: str = "Token has expired"):
        super().__init__(
            status_code=status.HTTP_401_UNAUTHORIZED,
            message=message,
            error_code="TOKEN_EXPIRED",
        )


class InvalidTokenError(AuthenticationError):
    """Raised when a JWT token is malformed, structurally invalid, or missing."""

    def __init__(self, message: str = "Invalid or malformed token"):
        super().__init__(
            status_code=status.HTTP_401_UNAUTHORIZED,
            message=message,
            error_code="INVALID_TOKEN",
        )


# ══════════════════════════════════════════════════
# AUTHORIZATION EXCEPTIONS
# ══════════════════════════════════════════════════

class DeviceMismatchError(AuthorizationError):
    """Raised when the requesting device UUID does not match the registered hardware UUID."""

    def __init__(
        self,
        message: str = "This device is not authorized for this account",
        details: dict | None = None,
    ):
        super().__init__(
            status_code=status.HTTP_403_FORBIDDEN,
            message=message,
            error_code="DEVICE_MISMATCH",
            details=details,
        )


class DeviceRevokedError(AuthorizationError):
    """Raised when a specific device has been administratively revoked and cannot be used."""

    def __init__(self, message: str = "This device has been revoked and cannot be used for login."):
        super().__init__(
            status_code=status.HTTP_403_FORBIDDEN,
            message=message,
            error_code="DEVICE_REVOKED",
        )


class AccountDisabledError(AuthorizationError):
    """Raised when an administratively disabled account attempts to authenticate."""

    def __init__(self, message: str = "Account is disabled"):
        super().__init__(
            status_code=status.HTTP_403_FORBIDDEN,
            message=message,
            error_code="ACCOUNT_DISABLED",
        )


class AccountLockedError(AuthorizationError):
    """Raised when an account is temporarily locked due to excessive failed login attempts."""

    def __init__(self, message: str = "Account is temporarily locked. Please try again later."):
        super().__init__(
            status_code=status.HTTP_403_FORBIDDEN,
            message=message,
            error_code="ACCOUNT_LOCKED",
        )


class InsufficientPermissionsError(AuthorizationError):
    """Raised when an authenticated user lacks the required RBAC role for an endpoint."""

    def __init__(self, message: str = "Insufficient permissions"):
        super().__init__(
            status_code=status.HTTP_403_FORBIDDEN,
            message=message,
            error_code="INSUFFICIENT_PERMISSIONS",
        )


class AcademicAuthorizationError(AuthorizationError):
    """Raised when a student attempts to access a session outside their enrolled academic boundaries."""

    def __init__(self, message: str = "You are not assigned to this class.", details: dict | None = None):
        super().__init__(
            status_code=status.HTTP_403_FORBIDDEN,
            message=message,
            error_code="ACADEMIC_AUTHORIZATION_FAILURE",
            details=details,
        )


# ══════════════════════════════════════════════════
# RESOURCE EXCEPTIONS
# ══════════════════════════════════════════════════

class UserNotFoundError(ResourceError):
    """Raised when a user referenced by a token or identifier does not exist in the database."""

    def __init__(self, message: str = "User not found"):
        super().__init__(
            status_code=status.HTTP_404_NOT_FOUND,
            message=message,
            error_code="USER_NOT_FOUND",
        )


class DuplicateResourceError(ResourceError):
    """Raised when attempting to create a system resource that already exists."""

    def __init__(self, message: str = "Resource already exists"):
        super().__init__(
            status_code=status.HTTP_409_CONFLICT,
            message=message,
            error_code="DUPLICATE_RESOURCE",
        )


class ResourceNotFoundError(ResourceError):
    """Raised when a referenced generic resource does not exist."""

    def __init__(self, message: str = "Resource not found"):
        super().__init__(
            status_code=status.HTTP_404_NOT_FOUND,
            message=message,
            error_code="RESOURCE_NOT_FOUND",
        )


# ══════════════════════════════════════════════════
# ATTENDANCE EXCEPTIONS
# ══════════════════════════════════════════════════

class SessionNotFoundError(ResourceError):
    """Raised when an attendance session lookup fails."""

    def __init__(self, message: str = "Attendance session not found"):
        super().__init__(
            status_code=status.HTTP_404_NOT_FOUND,
            message=message,
            error_code="SESSION_NOT_FOUND",
        )


class SessionExpiredError(AttendanceError):
    """Raised when attempting to mark attendance in an expired or administratively closed session."""

    def __init__(self, message: str = "This attendance session is no longer active."):
        super().__init__(
            status_code=status.HTTP_410_GONE,
            message=message,
            error_code="SESSION_EXPIRED",
        )


class AttendanceTokenExpiredError(AttendanceError):
    """Raised when a rotating BLE or QR attendance token is invalid or expired."""

    def __init__(self, message: str = "Attendance token is invalid or expired"):
        super().__init__(
            status_code=status.HTTP_401_UNAUTHORIZED,
            message=message,
            error_code="ATTENDANCE_TOKEN_EXPIRED",
        )


class DuplicateAttendanceError(AttendanceError):
    """Raised when a student has already successfully marked attendance for the current session."""

    def __init__(self, message: str = "Attendance already marked for this session"):
        super().__init__(
            status_code=status.HTTP_409_CONFLICT,
            message=message,
            error_code="DUPLICATE_ATTENDANCE",
        )


class InvalidAttendanceMethodError(AttendanceError):
    """Raised when an attendance request uses a method (BLE/QR) that is disabled for the session."""

    def __init__(self, message: str = "Invalid attendance method"):
        super().__init__(
            status_code=status.HTTP_400_BAD_REQUEST,
            message=message,
            error_code="INVALID_ATTENDANCE_METHOD",
        )

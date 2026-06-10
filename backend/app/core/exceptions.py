"""
APAS Backend — Application Exceptions

Custom exception hierarchy for structured error handling.
Each exception maps to a specific HTTP status code and error_code
used in the standard API error response.
"""

from fastapi import HTTPException, status


class APASException(HTTPException):
    """Base exception for all APAS application errors."""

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


# ── Authentication Exceptions ─────────────────────────

class InvalidCredentialsError(APASException):
    """Raised when login credentials are incorrect."""

    def __init__(self, message: str = "Invalid credentials"):
        super().__init__(
            status_code=status.HTTP_401_UNAUTHORIZED,
            message=message,
            error_code="INVALID_CREDENTIALS",
        )


class TokenExpiredError(APASException):
    """Raised when a JWT token has expired."""

    def __init__(self, message: str = "Token has expired"):
        super().__init__(
            status_code=status.HTTP_401_UNAUTHORIZED,
            message=message,
            error_code="TOKEN_EXPIRED",
        )


class InvalidTokenError(APASException):
    """Raised when a JWT token is malformed or invalid."""

    def __init__(self, message: str = "Invalid or malformed token"):
        super().__init__(
            status_code=status.HTTP_401_UNAUTHORIZED,
            message=message,
            error_code="INVALID_TOKEN",
        )


class DeviceMismatchError(APASException):
    """Raised when the device UUID does not match the registered device."""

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


class AccountDisabledError(APASException):
    """Raised when an inactive/disabled account attempts to authenticate."""

    def __init__(self, message: str = "Account is disabled"):
        super().__init__(
            status_code=status.HTTP_403_FORBIDDEN,
            message=message,
            error_code="ACCOUNT_DISABLED",
        )


# ── Authorization Exceptions ──────────────────────────

class InsufficientPermissionsError(APASException):
    """Raised when a user lacks the required role for an endpoint."""

    def __init__(self, message: str = "Insufficient permissions"):
        super().__init__(
            status_code=status.HTTP_403_FORBIDDEN,
            message=message,
            error_code="INSUFFICIENT_PERMISSIONS",
        )


class UserNotFoundError(APASException):
    """Raised when a user referenced by token does not exist in the DB."""

    def __init__(self, message: str = "User not found"):
        super().__init__(
            status_code=status.HTTP_404_NOT_FOUND,
            message=message,
            error_code="USER_NOT_FOUND",
        )


# ── Resource Exceptions ───────────────────────────────

class DuplicateResourceError(APASException):
    """Raised when attempting to create a resource that already exists."""

    def __init__(self, message: str = "Resource already exists"):
        super().__init__(
            status_code=status.HTTP_409_CONFLICT,
            message=message,
            error_code="DUPLICATE_RESOURCE",
        )


class ResourceNotFoundError(APASException):
    """Raised when a referenced resource does not exist."""

    def __init__(self, message: str = "Resource not found"):
        super().__init__(
            status_code=status.HTTP_404_NOT_FOUND,
            message=message,
            error_code="RESOURCE_NOT_FOUND",
        )


# ── Attendance Exceptions ─────────────────────────────

class SessionNotFoundError(APASException):
    """Raised when an attendance session does not exist."""

    def __init__(self, message: str = "Attendance session not found"):
        super().__init__(
            status_code=status.HTTP_404_NOT_FOUND,
            message=message,
            error_code="SESSION_NOT_FOUND",
        )


class SessionExpiredError(APASException):
    """Raised when an attendance session is expired or inactive."""

    def __init__(self, message: str = "Attendance session is expired or inactive"):
        super().__init__(
            status_code=status.HTTP_410_GONE,
            message=message,
            error_code="SESSION_EXPIRED",
        )


class AttendanceTokenExpiredError(APASException):
    """Raised when an attendance token is invalid or expired."""

    def __init__(self, message: str = "Attendance token is invalid or expired"):
        super().__init__(
            status_code=status.HTTP_401_UNAUTHORIZED,
            message=message,
            error_code="ATTENDANCE_TOKEN_EXPIRED",
        )


class DuplicateAttendanceError(APASException):
    """Raised when a student has already marked attendance for a session."""

    def __init__(self, message: str = "Attendance already marked for this session"):
        super().__init__(
            status_code=status.HTTP_409_CONFLICT,
            message=message,
            error_code="DUPLICATE_ATTENDANCE",
        )


class GeofenceViolationError(APASException):
    """Raised when the student is outside the geofence radius."""

    def __init__(self, message: str = "Outside attendance zone", details: dict | None = None):
        super().__init__(
            status_code=status.HTTP_403_FORBIDDEN,
            message=message,
            error_code="GEOFENCE_VIOLATION",
            details=details,
        )


class InvalidAttendanceMethodError(APASException):
    """Raised when the attendance method is not allowed for the session."""

    def __init__(self, message: str = "Invalid attendance method"):
        super().__init__(
            status_code=status.HTTP_400_BAD_REQUEST,
            message=message,
            error_code="INVALID_ATTENDANCE_METHOD",
        )


class LowAccuracyError(APASException):
    """Raised when GPS accuracy is too low."""

    def __init__(self, message: str = "GPS accuracy is too low to verify location", details: dict | None = None):
        super().__init__(
            status_code=status.HTTP_403_FORBIDDEN,
            message=message,
            error_code="LOW_GPS_ACCURACY",
            details=details,
        )


class MockLocationError(APASException):
    """Raised when a mock location provider is detected."""

    def __init__(self, message: str = "Mock location detected. Please disable mock locations.", details: dict | None = None):
        super().__init__(
            status_code=status.HTTP_403_FORBIDDEN,
            message=message,
            error_code="MOCK_LOCATION_DETECTED",
            details=details,
        )


class LocationDataMissingError(APASException):
    """Raised when location data is required but missing from the request."""

    def __init__(self, message: str = "Location data is required for this attendance session.", details: dict | None = None):
        super().__init__(
            status_code=status.HTTP_400_BAD_REQUEST,
            message=message,
            error_code="LOCATION_DATA_MISSING",
            details=details,
        )

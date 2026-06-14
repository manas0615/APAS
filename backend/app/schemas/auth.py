"""
APAS Backend — Authentication Pydantic Schemas

Request/response schemas for all auth endpoints.
Follows the API contracts from api_contracts.md.
"""

from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


# ── Request Schemas ────────────────────────────────────

class StudentLoginRequest(BaseModel):
    """POST /auth/student/login — request body."""

    prn: str = Field(..., min_length=1, max_length=50, description="Student PRN")
    password: str = Field(..., min_length=8, description="Account password")
    device_uuid: str = Field(
        ..., min_length=1, max_length=255, description="Device UUID"
    )
    platform: str = Field(
        default="android", max_length=50, description="Device platform"
    )


class FacultyLoginRequest(BaseModel):
    """POST /auth/faculty/login — request body."""

    faculty_code: str = Field(
        ..., min_length=1, max_length=50, description="Faculty code"
    )
    password: str = Field(..., min_length=8, description="Account password")


class RefreshTokenRequest(BaseModel):
    """POST /auth/refresh — request body."""

    refresh_token: str = Field(..., description="Valid refresh token")


class LogoutRequest(BaseModel):
    """POST /auth/logout — request body."""

    refresh_token: Optional[str] = Field(None, description="Optional refresh token to revoke")


class AdminLoginRequest(BaseModel):
    """POST /auth/admin/login — request body."""

    username: str = Field(
        ..., min_length=1, max_length=100, description="Admin username"
    )
    password: str = Field(..., min_length=8, description="Admin password")
    device_uuid: str = Field(
        default="admin-device", max_length=255, description="Device identifier"
    )

class ChangePasswordRequest(BaseModel):
    """POST /auth/change-password — request body."""

    current_password: str = Field(..., min_length=1, description="Current password")
    new_password: str = Field(..., min_length=8, description="New strong password")

class PasswordResetRequest(BaseModel):
    identifier: str = Field(..., min_length=1, description="Email or PRN")

class PasswordResetConfirm(BaseModel):
    token: str = Field(..., description="Reset Token")
    new_password: str = Field(..., min_length=8, description="New strong password")

class AdminForcePasswordReset(BaseModel):
    user_id: UUID
    role: str = Field(..., description="STUDENT, FACULTY, or ADMIN")
    new_password: str = Field(..., min_length=8, description="New strong password")

class UpdateProfileRequest(BaseModel):
    """PUT /auth/me — request body."""
    email: Optional[str] = Field(None, description="Updated email address")
    phone_number: Optional[str] = Field(None, description="Updated phone number")



# ── Response Data Schemas ──────────────────────────────

class StudentInfo(BaseModel):
    """Student info included in login response."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    prn: str
    full_name: str
    email: Optional[str] = None
    semester: int
    force_password_change: bool = False


class FacultyInfo(BaseModel):
    """Faculty info included in login response."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    faculty_code: str
    full_name: str
    email: Optional[str] = None
    force_password_change: bool = False


class AdminInfo(BaseModel):
    """Admin info included in login response."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    username: str
    role: str
    force_password_change: bool = False


class TokenPair(BaseModel):
    """Access + refresh token pair."""

    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class StudentLoginData(BaseModel):
    """Data payload for student login response."""

    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    student: StudentInfo


class FacultyLoginData(BaseModel):
    """Data payload for faculty login response."""

    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    faculty: FacultyInfo


class AdminLoginData(BaseModel):
    """Data payload for admin login response."""

    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    admin: AdminInfo


class RefreshData(BaseModel):
    """Data payload for token refresh response."""

    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class CurrentUserData(BaseModel):
    """Data payload for GET /auth/me response."""

    id: UUID
    identifier: str  # PRN for students, faculty_code for faculty
    full_name: str
    email: Optional[str] = None
    role: str
    force_password_change: bool = False


# ── Standard Response Wrappers ─────────────────────────

class AuthResponse(BaseModel):
    """Standard auth success response."""

    success: bool = True
    message: str
    data: Optional[dict] = None


class StudentLoginResponse(BaseModel):
    """POST /auth/student/login — response."""

    success: bool = True
    message: str = "Login successful"
    data: StudentLoginData


class FacultyLoginResponse(BaseModel):
    """POST /auth/faculty/login — response."""

    success: bool = True
    message: str = "Login successful"
    data: FacultyLoginData


class AdminLoginResponse(BaseModel):
    """POST /auth/admin/login — response."""

    success: bool = True
    message: str = "Login successful"
    data: AdminLoginData


class RefreshResponse(BaseModel):
    """POST /auth/refresh — response."""

    success: bool = True
    message: str = "Token refreshed"
    data: RefreshData


class MeResponse(BaseModel):
    """GET /auth/me — response."""

    success: bool = True
    message: str = "OK"
    data: CurrentUserData

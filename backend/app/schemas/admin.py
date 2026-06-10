"""
APAS Backend — Admin Management Pydantic Schemas

Request/response schemas for admin-controlled user management endpoints.
Passwords are accepted in creation requests but NEVER returned in responses.
"""

from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


# ══════════════════════════════════════════════════════
# REQUEST SCHEMAS
# ══════════════════════════════════════════════════════

class CreateStudentRequest(BaseModel):
    """POST /admin/students — request body."""

    prn: str = Field(
        ..., min_length=1, max_length=50, description="Unique student PRN"
    )
    full_name: str = Field(
        ..., min_length=1, max_length=255, description="Student full name"
    )
    password: str = Field(
        ..., min_length=8, max_length=128, description="Initial password (hashed server-side)"
    )
    email: Optional[str] = Field(
        None, max_length=255, description="Student email"
    )
    department_id: Optional[UUID] = Field(
        None, description="Department UUID"
    )
    class_id: Optional[UUID] = Field(
        None, description="Class UUID"
    )
    semester: int = Field(
        default=1, ge=1, le=12, description="Current semester"
    )
    phone_number: Optional[str] = Field(
        None, max_length=20, description="Phone number"
    )


class CreateFacultyRequest(BaseModel):
    """POST /admin/faculty — request body."""

    faculty_code: str = Field(
        ..., min_length=1, max_length=50, description="Unique faculty code"
    )
    full_name: str = Field(
        ..., min_length=1, max_length=255, description="Faculty full name"
    )
    password: str = Field(
        ..., min_length=8, max_length=128, description="Initial password (hashed server-side)"
    )
    email: Optional[str] = Field(
        None, max_length=255, description="Faculty email"
    )
    department_id: Optional[UUID] = Field(
        None, description="Department UUID"
    )


# ══════════════════════════════════════════════════════
# RESPONSE DATA SCHEMAS (never expose password_hash)
# ══════════════════════════════════════════════════════

class StudentOut(BaseModel):
    """Student record — safe for API responses (no password_hash)."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    prn: str
    full_name: str
    email: Optional[str] = None
    department_id: Optional[UUID] = None
    class_id: Optional[UUID] = None
    semester: int
    phone_number: Optional[str] = None
    is_active: bool
    created_at: datetime


class FacultyOut(BaseModel):
    """Faculty record — safe for API responses (no password_hash)."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    faculty_code: str
    full_name: str
    email: Optional[str] = None
    department_id: Optional[UUID] = None
    is_active: bool
    created_at: datetime


# ══════════════════════════════════════════════════════
# RESPONSE WRAPPERS
# ══════════════════════════════════════════════════════

class CreateStudentResponse(BaseModel):
    """POST /admin/students — response."""

    success: bool = True
    message: str = "Student created successfully"
    data: StudentOut


class CreateFacultyResponse(BaseModel):
    """POST /admin/faculty — response."""

    success: bool = True
    message: str = "Faculty created successfully"
    data: FacultyOut


class StudentListResponse(BaseModel):
    """GET /admin/students — response."""

    success: bool = True
    message: str = "OK"
    data: list[StudentOut]
    total: int


class FacultyListResponse(BaseModel):
    """GET /admin/faculty — response."""

    success: bool = True
    message: str = "OK"
    data: list[FacultyOut]
    total: int


class AdminDashboardStatsOut(BaseModel):
    """Admin operational dashboard statistics."""
    total_students: int
    total_faculty: int
    active_sessions: int
    attendance_today: int
    fraud_alerts: int
    registered_devices: int


class DashboardStatsResponse(BaseModel):
    """GET /admin/dashboard/stats — response."""
    success: bool = True
    message: str = "OK"
    data: AdminDashboardStatsOut


class DeviceRegistryOut(BaseModel):
    """Device registry record."""
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    student_id: UUID
    student_prn: str
    student_name: str
    device_uuid: str
    platform: str
    is_active: bool
    registered_at: datetime
    last_used_at: datetime


class DeviceListResponse(BaseModel):
    """GET /admin/devices — response."""
    success: bool = True
    message: str = "OK"
    data: list[DeviceRegistryOut]
    total: int


class DeviceRevokeResponse(BaseModel):
    """DELETE /admin/devices/{device_id} — response."""
    success: bool = True
    message: str = "Device revoked successfully"

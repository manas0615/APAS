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
        ..., min_length=1, max_length=50, description="Unique student PRN",
        pattern=r"^[a-zA-Z0-9]+$"
    )
    roll_number: Optional[str] = Field(
        None, max_length=20, description="Class-scoped Roll Number",
        pattern=r"^\d+$"
    )
    full_name: str = Field(
        ..., min_length=1, max_length=255, description="Student full name",
        pattern=r"^[a-zA-Z\s]+$"
    )
    email: Optional[str] = Field(
        None, max_length=255, description="Student email",
        pattern=r".*@.*"
    )
    department_id: UUID = Field(
        ..., description="Department UUID"
    )
    class_id: UUID = Field(
        ..., description="Class UUID"
    )
    phone_number: Optional[str] = Field(
        None, max_length=20, description="Phone number",
        pattern=r"^\d+$"
    )


class CreateFacultyRequest(BaseModel):
    """POST /admin/faculty — request body."""

    faculty_code: str = Field(
        ..., min_length=1, max_length=50, description="Unique faculty code",
        pattern=r"^[a-zA-Z0-9]+$"
    )
    full_name: str = Field(
        ..., min_length=1, max_length=255, description="Faculty full name",
        pattern=r"^[a-zA-Z\s]+$"
    )
    email: Optional[str] = Field(
        None, max_length=255, description="Faculty email",
        pattern=r".*@.*"
    )
    department_id: UUID = Field(
        ..., description="Department UUID"
    )

class UpdateStudentRequest(BaseModel):
    """PUT /admin/students/{id} — request body."""
    class_id: Optional[UUID] = None
    department_id: Optional[UUID] = None
    roll_number: Optional[str] = Field(None, max_length=20, pattern=r"^\d+$")
    full_name: Optional[str] = Field(None, min_length=1, max_length=255, pattern=r"^[a-zA-Z\s]+$")
    email: Optional[str] = Field(None, max_length=255, pattern=r".*@.*")
    phone_number: Optional[str] = Field(None, max_length=20, pattern=r"^\d+$")
    is_active: Optional[bool] = None

class UpdateFacultyRequest(BaseModel):
    """PUT /admin/faculty/{id} — request body."""
    full_name: Optional[str] = None
    email: Optional[str] = None
    department_id: Optional[UUID] = None
    is_active: Optional[bool] = None

class BulkPromoteRequest(BaseModel):
    """POST /admin/classes/promote — request body."""
    source_class_id: UUID
    target_class_id: UUID
    student_ids: list[UUID]
    dry_run: bool = False
    override_semester_check: bool = False

class BulkPromoteResponse(BaseModel):
    success: bool = True
    message: str
    eligible_count: int
    skipped_count: int
    validation_errors: list[str]

class BulkEnrollmentRequest(BaseModel):
    student_ids: list[UUID]
    subject_ids: list[UUID]
    enrollment_type: str = Field(..., description="Type of enrollment (e.g. REGULAR, ELECTIVE, OPEN_ELECTIVE)")
    academic_year: str = Field(..., description="e.g. 2026-27")
    semester_at_enrollment: int

class BulkEnrollmentResponse(BaseModel):
    assigned_count: int

class EnrollmentBucketSubject(BaseModel):
    id: UUID
    subject_code: str
    subject_name: str
    subject_type: str
    credits: Optional[int]

class EnrollmentBucketResponse(BaseModel):
    data: list[EnrollmentBucketSubject]

class RolloverRequest(BaseModel):
    """POST /admin/academic-years/rollover — request body."""
    source_academic_year: str
    target_academic_year: str
    preview: bool = False

class RolloverResponse(BaseModel):
    success: bool = True
    message: str
    classes_to_create: int
    duplicates_detected: int

class BulkResetRequest(BaseModel):
    """POST /admin/.../bulk-reset — request body."""
    user_ids: list[UUID]

class BulkResetResult(BaseModel):
    name: str
    identifier: str # PRN or Faculty Code
    temporary_password: str

class BulkDeleteRequest(BaseModel):
    """POST /admin/.../bulk-delete — request body."""
    ids: list[UUID]

class BulkDeleteResponse(BaseModel):
    success: bool = True
    message: str = "Deleted successfully"
    deleted_count: int

class FactoryResetRequest(BaseModel):
    password: str

class FactoryResetResponse(BaseModel):
    success: bool = True
    message: str = "Factory reset completed successfully"

class BulkResetResponse(BaseModel):
    success: bool = True
    message: str = "Passwords reset successfully"
    data: list[BulkResetResult]

class BulkImportResult(BaseModel):
    name: str
    identifier: str # PRN or Faculty Code
    temporary_password: str

class BulkImportResponse(BaseModel):
    success: bool = True
    message: str = "Import processed"
    imported_count: int
    failed_count: int
    errors: list[str] # List of error messages (e.g. "Row 2: PRN already exists")
    data: list[BulkImportResult]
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
    roll_number: Optional[str] = None
    department_id: Optional[UUID] = None
    class_id: Optional[UUID] = None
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
    temporary_password: str
    data: StudentOut


class CreateFacultyResponse(BaseModel):
    """POST /admin/faculty — response."""

    success: bool = True
    message: str = "Faculty created successfully"
    temporary_password: str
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
    roll_number: Optional[str] = None
    class_name: Optional[str] = None
    department_name: Optional[str] = None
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

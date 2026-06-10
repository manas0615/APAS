"""
APAS Backend — Attendance Pydantic Schemas

Request/response schemas for attendance session and marking endpoints.
"""

from datetime import datetime, timezone
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


# ══════════════════════════════════════════════════
# SESSION REQUEST SCHEMAS
# ══════════════════════════════════════════════════

class StartSessionRequest(BaseModel):
    """POST /attendance/sessions/start — request body."""

    subject_name: str = Field(
        ..., min_length=1, max_length=255, description="Subject name"
    )
    class_id: UUID = Field(..., description="Target class UUID")
    department_id: UUID = Field(..., description="Department UUID")
    classroom: Optional[str] = Field(None, max_length=100, description="Classroom name")
    semester: Optional[int] = Field(None, description="Semester number")
    division: Optional[str] = Field(None, max_length=50, description="Division name")
    lecture_type: str = Field(default="LECTURE", max_length=50, description="Lecture type")
    duration_minutes: int = Field(
        default=60, ge=5, le=480, description="Session duration in minutes"
    )
    latitude: Optional[float] = Field(
        None, ge=-90, le=90, description="Faculty latitude"
    )
    longitude: Optional[float] = Field(
        None, ge=-180, le=180, description="Faculty longitude"
    )
    geofence_radius_meters: int = Field(
        default=100, ge=10, le=1000, description="Geofence radius in meters"
    )
    allowed_methods: str = Field(
        default="BLE,QR", max_length=50,
        description="Comma-separated allowed methods: BLE,QR"
    )


# ══════════════════════════════════════════════════
# ATTENDANCE MARK REQUEST SCHEMAS
# ══════════════════════════════════════════════════

class MarkAttendanceRequest(BaseModel):
    """POST /attendance/mark — request body."""

    attendance_token: str = Field(
        ..., min_length=1, description="Current attendance token from session"
    )
    session_id: UUID = Field(..., description="Attendance session UUID")
    attendance_method: str = Field(
        ..., description="Attendance method: BLE or QR"
    )
    device_uuid: str = Field(
        ..., min_length=1, max_length=255, description="Student device UUID"
    )
    latitude: Optional[float] = Field(
        None, ge=-90, le=90, description="Student latitude"
    )
    longitude: Optional[float] = Field(
        None, ge=-180, le=180, description="Student longitude"
    )
    accuracy: Optional[float] = Field(
        None, description="GPS accuracy in meters"
    )
    is_mock_location: Optional[bool] = Field(
        False, description="Whether the location was mocked by the OS"
    )


# ══════════════════════════════════════════════════
# RESPONSE DATA SCHEMAS
# ══════════════════════════════════════════════════

class SessionOut(BaseModel):
    """Attendance session data for API responses."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    faculty_id: UUID
    subject_name: str
    class_id: Optional[UUID] = None
    department_id: Optional[UUID] = None
    department_name: Optional[str] = None
    classroom: Optional[str] = None
    semester: Optional[int] = None
    division: Optional[str] = None
    academic_year: Optional[str] = None
    lecture_type: str
    is_active: bool
    is_broadcasting: bool
    started_at: datetime
    expires_at: datetime
    ended_at: Optional[datetime] = None
    current_token: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    geofence_radius_meters: int
    allowed_methods: str
    created_at: datetime


class SessionOutPublic(BaseModel):
    """Session info visible to students (no token exposed)."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    subject_name: str
    faculty_id: UUID
    department_name: Optional[str] = None
    academic_year: Optional[str] = None
    classroom: Optional[str] = None
    semester: Optional[int] = None
    division: Optional[str] = None
    lecture_type: str
    is_active: bool
    is_broadcasting: bool
    started_at: datetime
    expires_at: datetime
    server_time: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    allowed_methods: str


class AttendanceRecordOut(BaseModel):
    """Attendance record for API responses."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    session_id: UUID
    student_id: UUID
    attendance_method: str
    marked_at: datetime
    status: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    validation_mode: Optional[str] = None

class AttendanceHistoryOut(BaseModel):
    id: UUID
    subject: str
    date: datetime
    status: str
    method: str
    validation_mode: Optional[str] = None


class TokenResponse(BaseModel):
    session_id: UUID
    token: str
    generated_at: datetime
    expires_in_seconds: int


# ══════════════════════════════════════════════════
# RESPONSE WRAPPERS
# ══════════════════════════════════════════════════

class StartSessionResponse(BaseModel):
    """POST /attendance/sessions/start — response."""

    success: bool = True
    message: str = "Session started"
    data: SessionOut


class EndSessionResponse(BaseModel):
    """POST /attendance/sessions/end/{session_id} — response."""

    success: bool = True
    message: str = "Session ended"
    data: SessionOut


class MarkAttendanceResponse(BaseModel):
    """POST /attendance/mark — response."""

    success: bool = True
    message: str = "Attendance marked successfully"
    data: AttendanceRecordOut


class ActiveSessionsResponse(BaseModel):
    """GET /attendance/sessions/active — response."""

    success: bool = True
    message: str = "OK"
    data: list[SessionOutPublic]


class AttendanceHistoryResponse(BaseModel):
    """GET /attendance/history — response."""

    success: bool = True
    message: str = "OK"
    data: list[AttendanceHistoryOut]
    total: int


# ══════════════════════════════════════════════════
# NEW RESPONSES
# ══════════════════════════════════════════════════

class LiveSessionStudent(BaseModel):
    id: UUID
    student_name: str
    prn: str
    status: str
    marked_at: datetime
    method: str
    validation_mode: Optional[str] = None
    device_status: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    accuracy: Optional[float] = None
    distance_from_classroom: Optional[float] = None
    inside_geofence: Optional[bool] = None
    is_mock_location: Optional[bool] = None
    classroom: Optional[str] = None

class LiveSessionData(BaseModel):
    session_id: UUID
    subject_name: str
    present_count: int
    late_count: int
    is_locked: bool
    expires_at: datetime
    server_time: datetime
    students: list[LiveSessionStudent]

class SessionReportData(BaseModel):
    # Session Metadata
    session_id: UUID
    subject: str
    faculty_name: str
    department_name: Optional[str] = None
    academic_year: Optional[str] = None
    classroom: Optional[str] = None
    duration_minutes: int
    started_at: datetime
    ended_at: Optional[datetime] = None
    
    # Core Stats
    expected_count: int
    present_count: int
    late_count: int
    absent_count: int
    fraud_attempts: int
    attendance_percentage: float
    
    # Operational Metrics
    earliest_check_in: Optional[datetime] = None
    latest_check_in: Optional[datetime] = None
    average_check_in_delay_seconds: Optional[int] = None
    
    # Location Intelligence
    average_distance_meters: Optional[float] = None
    maximum_distance_meters: Optional[float] = None
    minimum_distance_meters: Optional[float] = None
    polygon_accepted_count: int = 0
    fallback_circle_accepted_count: int = 0
    legacy_circle_accepted_count: int = 0
    geofence_violations: int = 0
    mock_location_violations: int = 0
    low_accuracy_violations: int = 0
    location_missing_attempts: int = 0
    device_mismatch_attempts: int = 0
    
class FraudLogOut(BaseModel):
    id: UUID
    student_id: Optional[UUID]
    student_name: Optional[str] = None
    prn: Optional[str] = None
    fraud_type: str
    description: str
    logged_at: datetime
    device_identifier: Optional[str] = None
    distance_meters: Optional[float] = None
    accuracy_meters: Optional[float] = None
    validation_mode: Optional[str] = None
    classroom: Optional[str] = None
    severity: str = "LOW"
    attempt_status: str = "BLOCKED"

class AbsentStudentOut(BaseModel):
    student_id: UUID
    student_name: str
    prn: str
    overall_attendance_percentage: float
    last_attendance_date: Optional[datetime] = None

class LiveSessionResponse(BaseModel):
    success: bool = True
    message: str = "OK"
    data: LiveSessionData

class SessionReportResponse(BaseModel):
    success: bool = True
    message: str = "OK"
    data: SessionReportData

class FraudLogsResponse(BaseModel):
    success: bool = True
    message: str = "OK"
    data: list[FraudLogOut]

class AbsentStudentsResponse(BaseModel):
    success: bool = True
    message: str = "OK"
    data: list[AbsentStudentOut]

class ClassOut(BaseModel):
    id: UUID
    display_name: str
    semester: int
    division: str

class ClassListResponse(BaseModel):
    success: bool = True
    message: str = "OK"
    data: list[ClassOut]


# ══════════════════════════════════════════════════
# SESSION HISTORY SCHEMAS
# ══════════════════════════════════════════════════

class SessionHistoryItem(BaseModel):
    session_id: UUID
    subject_name: str
    department_name: Optional[str] = None
    academic_year: Optional[str] = None
    classroom: Optional[str]
    started_at: datetime
    ended_at: Optional[datetime]
    present_count: int
    late_count: int
    absent_count: int
    attendance_percentage: float

    model_config = ConfigDict(from_attributes=True)

class SessionHistoryPaginatedResponse(BaseModel):
    items: list[SessionHistoryItem]
    total: int
    page: int
    page_size: int
    total_pages: int

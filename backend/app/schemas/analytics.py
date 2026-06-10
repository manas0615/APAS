from typing import List, Optional
from pydantic import BaseModel

class TrendData(BaseModel):
    date: str
    count: int

class InstitutionalAnalytics(BaseModel):
    total_students: int
    total_faculty: int
    total_departments: int
    total_sessions: int
    active_sessions: int
    attendance_today: int
    attendance_this_week: int
    attendance_this_month: int
    fraud_alerts_today: int
    fraud_alerts_this_week: int
    fraud_alerts_this_month: int
    daily_attendance_trend: List[TrendData]
    weekly_attendance_trend: List[TrendData]
    monthly_attendance_trend: List[TrendData]

class DepartmentAnalytics(BaseModel):
    department_id: Optional[str]
    department_name: Optional[str]
    attendance_percentage: float
    session_count: int
    student_count: int
    fraud_count: int

class DepartmentAnalyticsResponse(BaseModel):
    departments: List[DepartmentAnalytics]
    highest_attendance_department: Optional[DepartmentAnalytics]
    lowest_attendance_department: Optional[DepartmentAnalytics]

class FacultyAnalytics(BaseModel):
    sessions_conducted: int
    students_reached: int
    average_attendance_percentage: float
    avg_session_attendance: float
    fraud_incidents: int
    geofence_violations: int

class SubjectAnalyticsItem(BaseModel):
    subject_name: str
    attendance_percentage: float
    session_count: int

class SubjectAnalyticsResponse(BaseModel):
    top_attendance_subjects: List[SubjectAnalyticsItem]
    lowest_attendance_subjects: List[SubjectAnalyticsItem]
    attendance_by_subject: List[SubjectAnalyticsItem]
    session_counts_by_subject: List[SubjectAnalyticsItem]

class ClassroomAnalyticsItem(BaseModel):
    classroom: Optional[str]
    sessions_per_classroom: int
    attendance_percentage: float
    geofence_violations: int
    fraud_attempts: int

class ClassroomAnalyticsResponse(BaseModel):
    classrooms: List[ClassroomAnalyticsItem]

class GeofenceMetrics(BaseModel):
    polygon_accepted_count: int = 0
    fallback_circle_accepted_count: int = 0
    legacy_circle_accepted_count: int = 0
    geofence_violations: int = 0
    mock_location_attempts: int = 0
    low_accuracy_attempts: int = 0
    location_missing_attempts: int = 0
    device_mismatch_attempts: int = 0

class GeofenceFacultyBreakdown(BaseModel):
    faculty_id: str
    faculty_name: str
    metrics: GeofenceMetrics

class GeofenceClassroomBreakdown(BaseModel):
    classroom: str
    faculty: List[GeofenceFacultyBreakdown]
    metrics: GeofenceMetrics

class GeofenceDepartmentBreakdown(BaseModel):
    department_id: str
    department_name: str
    classrooms: List[GeofenceClassroomBreakdown]
    metrics: GeofenceMetrics

class GeofenceAnalytics(BaseModel):
    institution_metrics: GeofenceMetrics
    departments: List[GeofenceDepartmentBreakdown]

class StudentAnalytics(BaseModel):
    attendance_percentage: float
    sessions_attended: int
    sessions_missed: int
    consecutive_absences: int
    fraud_attempts: int
    geofence_violations: int

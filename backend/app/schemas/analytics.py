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
    qr_count: int
    ble_count: int
    daily_attendance_trend: List[TrendData]
    weekly_attendance_trend: List[TrendData]
    monthly_attendance_trend: List[TrendData]
    device_registration_trend: List[TrendData]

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
    fraud_attempts: int

class ClassroomAnalyticsResponse(BaseModel):
    classrooms: List[ClassroomAnalyticsItem]

class SubjectAttendanceDetail(BaseModel):
    subject_name: str
    attendance_percentage: float
    expected_sessions: int
    present_sessions: int
    late_sessions: int
    absent_sessions: int

class StudentAnalyticsSummary(BaseModel):
    overall_expected: int
    overall_present: int
    overall_late: int
    overall_absent: int
    overall_percentage: float
    risk_status: str
    subjects: List[SubjectAttendanceDetail]

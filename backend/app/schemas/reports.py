from typing import List
from pydantic import BaseModel

class ReportTrendData(BaseModel):
    date: str
    attendance_percentage: float
    present: int
    late: int
    absent: int

class ReportSubjectData(BaseModel):
    subject_name: str
    expected: int
    present: int
    late: int
    absent: int
    percentage: float

class ReportStudentData(BaseModel):
    student_id: str
    prn: str
    full_name: str
    attendance_percentage: float

class ReportSummary(BaseModel):
    total_sessions: int
    expected_attendance: int
    present: int
    late: int
    absent: int
    attendance_percentage: float

class FacultyReportResponse(BaseModel):
    summary: ReportSummary
    trend: List[ReportTrendData]
    subject_breakdown: List[ReportSubjectData]
    defaulters: List[ReportStudentData]
    top_performers: List[ReportStudentData]

class StudentReportResponse(BaseModel):
    summary: ReportSummary
    trend: List[ReportTrendData]
    subject_breakdown: List[ReportSubjectData]
    risk_status: str

class DepartmentReportResponse(BaseModel):
    summary: ReportSummary
    trend: List[ReportTrendData]
    subject_breakdown: List[ReportSubjectData]
    defaulters: List[ReportStudentData]
    top_performers: List[ReportStudentData]

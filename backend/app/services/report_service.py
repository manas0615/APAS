"""
APAS Backend — Report Service Facade
This file acts as a compatibility layer following the Phase 11C Refactoring.
Do NOT add new logic here.
"""

from .reports.report_builder import ReportBuilder

class ReportService:
    """Facade for the refactored ReportBuilder"""
    get_faculty_report_data = staticmethod(ReportBuilder.get_faculty_report_data)
    get_student_report_data = staticmethod(ReportBuilder.get_student_report_data)

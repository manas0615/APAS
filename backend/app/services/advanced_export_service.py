"""
APAS Backend — Advanced Export Service Facade
This file acts as a compatibility layer following the Phase 11C Refactoring.
Do NOT add new logic here.
"""

from .reports.pdf_exporter import generate_faculty_pdf_report, generate_student_pdf_report
from .reports.csv_exporter import generate_csv_report

class AdvancedExportService:
    """Facade for the refactored exporter modules"""
    generate_faculty_pdf_report = staticmethod(generate_faculty_pdf_report)
    generate_student_pdf_report = staticmethod(generate_student_pdf_report)
    generate_csv_report = staticmethod(generate_csv_report)

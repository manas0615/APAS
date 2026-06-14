"""
APAS Backend — Analytics Service Facade
This file acts as a compatibility layer following the Phase 11C Refactoring.
Do NOT add new logic here.
"""

from .analytics.institutional_analytics import get_institutional_analytics, get_department_analytics, get_subject_analytics
from .analytics.faculty_analytics import get_faculty_analytics, get_faculty_student_stats
from .analytics.student_analytics import get_student_analytics
from .analytics.risk_analytics import get_classroom_analytics

class AnalyticsService:
    """Facade for AnalyticsService.get_faculty_student_stats static method"""
    get_faculty_student_stats = staticmethod(get_faculty_student_stats)

__all__ = [
    "get_institutional_analytics",
    "get_department_analytics",
    "get_subject_analytics",
    "get_faculty_analytics",
    "get_student_analytics",
    "get_classroom_analytics",
    "AnalyticsService",
]

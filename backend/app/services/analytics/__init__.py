from .institutional_analytics import get_institutional_analytics, get_department_analytics, get_subject_analytics
from .faculty_analytics import get_faculty_analytics, get_faculty_student_stats
from .student_analytics import get_student_analytics
from .risk_analytics import get_classroom_analytics

__all__ = [
    "get_institutional_analytics",
    "get_department_analytics",
    "get_subject_analytics",
    "get_faculty_analytics",
    "get_faculty_student_stats",
    "get_student_analytics",
    "get_classroom_analytics",
]

"""
APAS — Models package.

Import all models here so Alembic can discover them via `Base.metadata`.
"""

from app.models.base import TimestampMixin, UUIDPrimaryKeyMixin  # noqa: F401
from app.models.department import Department  # noqa: F401
from app.models.class_ import Class  # noqa: F401
from app.models.student import Student  # noqa: F401
from app.models.faculty import Faculty  # noqa: F401
from app.models.subject import Subject  # noqa: F401
from app.models.faculty_subject import FacultySubject  # noqa: F401
from app.models.admin import Admin  # noqa: F401
from app.models.device import DeviceRegistry  # noqa: F401
from app.models.attendance_session import AttendanceSession  # noqa: F401
from app.models.attendance_record import AttendanceRecord  # noqa: F401
from app.models.fraud_log import FraudLog  # noqa: F401
from app.models.audit_log import AuditLog  # noqa: F401
from app.models.notification import Notification  # noqa: F401
from app.models.classroom import Classroom  # noqa: F401
from app.models.early_warning import EarlyWarningAlert  # noqa: F401
from app.models.token_blocklist import TokenBlocklist  # noqa: F401
from app.models.student_enrollment import StudentEnrollment, EnrollmentType  # noqa: F401

__all__ = [
    "TimestampMixin",
    "UUIDPrimaryKeyMixin",
    "Department",
    "Class",
    "Student",
    "Faculty",
    "Subject",
    "FacultySubject",
    "Admin",
    "DeviceRegistry",
    "AttendanceSession",
    "AttendanceRecord",
    "FraudLog",
    "AuditLog",
    "NotificationQueue",
    "EarlyWarningAlert",
    "StudentEnrollment",
    "EnrollmentType",
]

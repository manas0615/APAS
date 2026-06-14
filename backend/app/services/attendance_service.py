"""
APAS Backend — Attendance Service Facade
This file acts as a compatibility layer following the Phase 11C Refactoring.
Do NOT add new logic here.
"""

from .attendance.session_service import SessionService
from .attendance.reporting_service import ReportingService
from .attendance.attendance_service import AttendanceService as OrchestratorService
from .attendance.fraud_service import FraudService

class AttendanceService:
    """Facade for the refactored attendance package"""
    
    # Session Management
    start_session = SessionService.start_session
    set_broadcasting_state = SessionService.set_broadcasting_state
    end_session = SessionService.end_session
    rotate_session_token = SessionService.rotate_session_token
    reconcile_active_sessions = SessionService.reconcile_active_sessions
    get_available_classes = SessionService.get_available_classes
    get_active_sessions = SessionService.get_active_sessions
    
    # Reporting
    get_attendance_history = ReportingService.get_attendance_history
    get_live_session_stats = ReportingService.get_live_session_stats
    get_session_report = ReportingService.get_session_report
    get_absent_students = ReportingService.get_absent_students
    list_sessions_history = ReportingService.list_sessions_history
    
    # Core Attendance
    mark_attendance = OrchestratorService.mark_attendance
    get_session_token = OrchestratorService.get_session_token
    
    # Fraud
    _log_fraud = FraudService.log_fraud
    get_session_fraud_logs = FraudService.get_session_fraud_logs

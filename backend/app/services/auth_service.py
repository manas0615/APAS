"""
APAS Backend — Authentication Service Layer Facade
This file acts as a compatibility layer following the Phase 11C Refactoring.
Do NOT add new logic here.
"""

from .auth.token_service import TokenService
from .auth.password_service import PasswordService
from .auth.device_service import DeviceService

class AuthService:
    """Facade for the refactored auth services"""
    
    # ── Student Login ──────────────────────────────────
    login_student = staticmethod(PasswordService.login_student)

    # ── Faculty Login ──────────────────────────────────
    login_faculty = staticmethod(PasswordService.login_faculty)

    # ── Admin Login ────────────────────────────────────
    login_admin = staticmethod(PasswordService.login_admin)

    # ── Token Refresh ──────────────────────────────────
    refresh_access_token = staticmethod(TokenService.refresh_access_token)

    # ── Get Current User ───────────────────────────────
    get_current_user_data = staticmethod(PasswordService.get_current_user_data)
    update_current_user_profile = staticmethod(PasswordService.update_current_user_profile)

    # ── Device Binding (private) ───────────────────────
    _validate_or_register_device = staticmethod(DeviceService._validate_or_register_device)

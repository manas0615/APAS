"""
APAS Backend — Auth Dependencies Facade
This file acts as a compatibility layer following the Phase 11C Refactoring.
Do NOT add new logic here.
"""

from app.security.authorization_security import (
    get_current_user,
    require_roles,
    require_student,
    require_faculty,
    require_admin,
    bearer_scheme,
)

__all__ = [
    "get_current_user",
    "require_roles",
    "require_student",
    "require_faculty",
    "require_admin",
    "bearer_scheme",
]

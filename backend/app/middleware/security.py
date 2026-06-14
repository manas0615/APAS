"""
APAS Backend — Security Middleware Facade
This file acts as a compatibility layer following the Phase 11C Refactoring.
Do NOT add new logic here.
"""

from app.security.request_security import SecurityMiddleware

__all__ = ["SecurityMiddleware"]

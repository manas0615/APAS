"""
APAS Backend — Rate Limiting Configuration Facade
This file acts as a compatibility layer following the Phase 11C Refactoring.
Do NOT add new logic here.
"""

from app.security.rate_limit_security import limiter, setup_rate_limiting

__all__ = ["limiter", "setup_rate_limiting"]

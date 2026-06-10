"""
APAS Backend — Rate Limiting Configuration

Provides application-wide rate limiting using slowapi.
Uses an in-memory cache for simplicity, falling back to IP based throttling.
"""

from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from fastapi import FastAPI
from slowapi.errors import RateLimitExceeded

# Global rate limiter using client IP as key
limiter = Limiter(key_func=get_remote_address)

def setup_rate_limiting(app: FastAPI):
    """Register the slowapi limiter and exception handler."""
    app.state.limiter = limiter
    app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

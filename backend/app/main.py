"""
APAS Backend — Application Entrypoint

Creates and configures the FastAPI application instance with:
  - Structured logging
  - CORS middleware
  - Request logging middleware
  - Exception handlers
  - API router mounting
  - Startup/shutdown lifecycle hooks
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app.api.router import api_router
from app.core.config import get_settings
from app.core.exceptions import APASException
from app.core.logging import get_logger, setup_logging
from app.db.engine import engine
from app.middleware.cors import add_cors_middleware
from app.middleware.request_logging import RequestLoggingMiddleware
from app.middleware.security import SecurityMiddleware
from app.core.rate_limit import setup_rate_limiting

# ── Initialize logging first ──────────────────────────
setup_logging()
logger = get_logger("apas.main")
settings = get_settings()

if settings.SENTRY_DSN:
    import sentry_sdk
    from sentry_sdk.integrations.fastapi import FastApiIntegration
    sentry_sdk.init(
        dsn=settings.SENTRY_DSN,
        enable_tracing=True,
        traces_sample_rate=1.0,
        environment=settings.ENVIRONMENT,
        integrations=[FastApiIntegration()]
    )

# ── Lifecycle hooks ────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Manage application startup and shutdown events."""
    logger.info(
        "Starting APAS backend",
        extra={
            "app": settings.APP_NAME,
            "version": settings.APP_VERSION,
            "environment": settings.ENVIRONMENT,
            "DEBUG_ALLOW_DEVICE_MISMATCH": settings.DEBUG_ALLOW_DEVICE_MISMATCH,
        },
    )

    # ── Production Safety Block ────────────────────────────
    if settings.is_production and settings.DEBUG_ALLOW_DEVICE_MISMATCH:
        logger.critical(
            "FATAL: DEBUG_ALLOW_DEVICE_MISMATCH cannot be enabled in production. "
            "Please update the .env file to set DEBUG_ALLOW_DEVICE_MISMATCH=false and restart."
        )
        import sys
        sys.exit(1)

    # ── Session Reconciliation ──────────────────────────────
    from app.db.engine import async_session
    from app.services.attendance_service import AttendanceService

    async with async_session() as session:
        try:
            await AttendanceService.reconcile_active_sessions(session)
        except Exception as e:
            logger.error(f"Failed to reconcile active sessions on startup: {e}")

    # ── Start Scheduler ──────────────────────────────────────
    from app.services.scheduler.scheduler import setup_scheduler, shutdown_scheduler
    setup_scheduler()

    yield
    # Shutdown
    shutdown_scheduler()
    
    # Shutdown: dispose of the async engine connection pool
    await engine.dispose()
    logger.info("APAS backend shutdown complete")


# ── Create FastAPI application ─────────────────────────
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Anti-Proxy Attendance System — Backend API",
    docs_url="/docs" if settings.is_development else None,
    redoc_url="/redoc" if settings.is_development else None,
    lifespan=lifespan,
)

setup_rate_limiting(app)

# ── Exception Handlers ────────────────────────────────

@app.exception_handler(APASException)
async def apas_exception_handler(request: Request, exc: APASException):
    """Handle all APAS custom exceptions with consistent JSON responses."""
    return JSONResponse(
        status_code=exc.status_code,
        content=exc.detail,
    )


# ── Middleware (order matters — outermost first) ───────
add_cors_middleware(app)
app.add_middleware(SecurityMiddleware)
app.add_middleware(RequestLoggingMiddleware)

# ── Routers ────────────────────────────────────────────
app.include_router(api_router, prefix="/api/v1")

# ── Root redirect ──────────────────────────────────────


@app.get("/", include_in_schema=False)
async def root():
    """Redirect root to API docs (development only) or return status."""
    return {
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "docs": "/docs" if settings.is_development else "disabled",
        "health": "/api/v1/health",
    }

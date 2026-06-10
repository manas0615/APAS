"""
APAS Backend — Dependency Injection

Central registry of FastAPI dependencies used across routers.
Dependencies provide a clean separation between route logic and infrastructure.

Usage:
    from app.api.dependencies import get_db_session, get_current_settings

    @router.get("/example")
    async def example(
        db: AsyncSession = Depends(get_db_session),
        settings: Settings = Depends(get_current_settings),
    ):
        ...
"""

from app.core.config import Settings, get_settings
from app.db.session import get_db

# Re-export auth dependencies for convenience
from app.api.auth.dependencies import (  # noqa: F401
    get_current_user,
    require_admin,
    require_faculty,
    require_roles,
    require_student,
)


async def get_db_session():
    """Yield an async database session — alias for `get_db`."""
    async for session in get_db():
        yield session


def get_current_settings() -> Settings:
    """Return the application settings singleton."""
    return get_settings()

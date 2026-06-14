"""
APAS Backend — Async Database Engine & Session Factory

Provides:
  - `engine`        — AsyncEngine connected to PostgreSQL via asyncpg
  - `async_session` — async sessionmaker for request-scoped sessions
  - `Base`          — declarative base for all ORM models
"""

from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase

from app.core.config import get_settings

settings = get_settings()

# ── Async Engine ──────────────────────────────────────
engine_kwargs = {
    "echo": settings.DATABASE_ECHO,
    "pool_pre_ping": True,
    "pool_size": 100,
    "max_overflow": 50,
}

if "neon.tech" in settings.DATABASE_URL:
    engine_kwargs["connect_args"] = {
        "prepared_statement_cache_size": 0,
        "ssl": "require"
    }

engine = create_async_engine(
    settings.DATABASE_URL,
    **engine_kwargs
)

# ── Async Session Factory ─────────────────────────────
async_session = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


# ── Declarative Base ──────────────────────────────────
class Base(DeclarativeBase):
    """Base class for all SQLAlchemy ORM models."""


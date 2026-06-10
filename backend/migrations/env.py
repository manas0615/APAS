"""
APAS — Alembic Environment Configuration

This module configures Alembic to:
  - Use the async SQLAlchemy engine from app.db.engine
  - Auto-detect model changes against Base.metadata
  - Support both offline (SQL generation) and online (live DB) migrations
"""

import asyncio
from logging.config import fileConfig

from alembic import context
from sqlalchemy import pool
from sqlalchemy.engine import Connection
from sqlalchemy.ext.asyncio import async_engine_from_config

from app.core.config import get_settings
from app.db.engine import Base

# Import all models so their tables are registered on Base.metadata.
# Add new model imports here as they are created.
import app.models  # noqa: F401

# ── Alembic Config ─────────────────────────────────────
config = context.config

# Set up Python logging from the alembic.ini [loggers] section
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# Override sqlalchemy.url with the real DATABASE_URL from settings
settings = get_settings()
# Alembic needs a sync-compatible URL for autogenerate introspection,
# but we run migrations through the async engine.
config.set_main_option("sqlalchemy.url", settings.DATABASE_URL)

# MetaData target for autogenerate
target_metadata = Base.metadata


# ── Offline Migrations (SQL script generation) ────────
def run_migrations_offline() -> None:
    """
    Run migrations in 'offline' mode.

    Generates SQL scripts without connecting to the database.
    """
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


# ── Online Migrations (live database) ─────────────────
def do_run_migrations(connection: Connection) -> None:
    """Execute migrations against an active connection."""
    context.configure(connection=connection, target_metadata=target_metadata)

    with context.begin_transaction():
        context.run_migrations()


async def run_async_migrations() -> None:
    """
    Create an async engine and run migrations within its connection.
    """
    connectable = async_engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    async with connectable.connect() as connection:
        await connection.run_sync(do_run_migrations)

    await connectable.dispose()


def run_migrations_online() -> None:
    """
    Run migrations in 'online' mode — connects to the live database.
    """
    asyncio.run(run_async_migrations())


# ── Entry point ────────────────────────────────────────
if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()

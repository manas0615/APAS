"""
APAS Backend — Seed Default Admin User

Run this script to create the default admin account in the database.
If the admin already exists, it will be skipped.

Usage:
    docker-compose exec api python -m app.scripts.seed_admin
    # or locally:
    python -m app.scripts.seed_admin
"""

import asyncio
import sys

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.logging import get_logger, setup_logging
from app.core.security import hash_password
from app.db.engine import async_session
from app.models.admin import Admin

setup_logging()
logger = get_logger("apas.scripts.seed_admin")

# Default admin credentials — change password after first login in production
DEFAULT_ADMIN_USERNAME = "admin"
DEFAULT_ADMIN_PASSWORD = "admin123"


async def seed_admin() -> None:
    """Create the default admin user if it doesn't already exist."""
    async with async_session() as db:
        # Check if admin already exists
        result = await db.execute(
            select(Admin).where(Admin.username == DEFAULT_ADMIN_USERNAME)
        )
        existing = result.scalar_one_or_none()

        if existing is not None:
            logger.info(
                "Default admin already exists, skipping seed",
                extra={"admin_id": str(existing.id)},
            )
            print(f"✓ Admin '{DEFAULT_ADMIN_USERNAME}' already exists (id: {existing.id})")
            return

        # Create admin
        admin = Admin(
            username=DEFAULT_ADMIN_USERNAME,
            password_hash=hash_password(DEFAULT_ADMIN_PASSWORD),
            role="ADMIN",
            is_active=True,
        )
        db.add(admin)
        await db.commit()
        await db.refresh(admin)

        logger.info(
            "Default admin created",
            extra={"admin_id": str(admin.id)},
        )
        print(f"✓ Admin '{DEFAULT_ADMIN_USERNAME}' created (id: {admin.id})")
        print(f"  Password: {DEFAULT_ADMIN_PASSWORD}")
        print("  ⚠ Change this password in production!")


if __name__ == "__main__":
    asyncio.run(seed_admin())

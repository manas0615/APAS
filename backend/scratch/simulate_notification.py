import asyncio
import sys
import uuid
from datetime import datetime, timezone
from sqlalchemy import select
from app.db.engine import async_session
from app.services.notification_service import NotificationService
from app.models.admin import Admin

async def simulate():
    async with async_session() as db:
        admin_res = await db.execute(select(Admin).limit(1))
        admin = admin_res.scalar_one_or_none()
        if admin:
            # Generate dummy notification
            await NotificationService.create_notification(
                db=db,
                user_id=admin.id,
                title="System Operational",
                message="Sprint 4 testing notification successfully generated.",
                notification_type="SYSTEM",
                severity="INFO",
                deduplication_key=f"test_{uuid.uuid4()}"
            )
            await db.commit()
            print("Successfully created dummy notification for admin.")
        else:
            print("No admin found.")

if __name__ == "__main__":
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(simulate())

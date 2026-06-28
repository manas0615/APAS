from datetime import datetime, timezone
from uuid import UUID
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import DeviceMismatchError, DeviceRevokedError
from app.core.logging import get_logger
from app.models.device import DeviceRegistry

logger = get_logger("apas.services.auth.device")

class DeviceService:
    @staticmethod
    async def _validate_or_register_device(
        db: AsyncSession,
        student_id: UUID,
        device_uuid: str,
        platform: str,
    ) -> None:
        # First, check the history of THIS specific device
        result = await db.execute(
            select(DeviceRegistry).where(
                DeviceRegistry.student_id == student_id,
                DeviceRegistry.device_uuid == device_uuid,
            ).order_by(DeviceRegistry.registered_at.desc())
        )
        existing_devices = result.scalars().all()
        
        # If this exact device is currently in a revoked state (and hasn't been reinstated)
        # We determine this by checking if ANY record is active. If there is an active record
        # for this UUID, then it is NOT revoked. If all records for this UUID are revoked, then it is banned.
        if existing_devices:
            is_currently_active = any(d.is_active for d in existing_devices)
            if not is_currently_active:
                logger.warning("Attempted login with revoked device", extra={"student_id": str(student_id), "device_uuid": device_uuid[:8] + "..."})
                raise DeviceRevokedError()
        
        # Next, check if there is ANY currently active device for this student
        result = await db.execute(
            select(DeviceRegistry).where(
                DeviceRegistry.student_id == student_id,
                DeviceRegistry.is_active == True,
            ).order_by(DeviceRegistry.last_used_at.desc())
        )
        # Use .first() instead of .scalar_one_or_none() to prevent MultipleResultsFound crashes
        active_device = result.scalars().first()

        if active_device is None:
            # If they have no active devices and this device is clean, register it
            new_device = DeviceRegistry(
                student_id=student_id,
                device_uuid=device_uuid,
                platform=platform,
                is_active=True,
            )
            db.add(new_device)
            await db.flush()
            logger.info("Device registered (first login)", extra={"student_id": str(student_id), "platform": platform})
            return

        if active_device.device_uuid != device_uuid:
            logger.warning("Device mismatch detected", extra={
                "student_id": str(student_id),
                "expected_device": active_device.device_uuid[:8] + "...",
                "received_device": device_uuid[:8] + "..."
            })
            
            from app.core.config import get_settings
            settings = get_settings()
            
            if settings.DEBUG_ALLOW_DEVICE_MISMATCH:
                logger.warning("Bypassing DEVICE_MISMATCH rejection in auth login due to DEBUG_ALLOW_DEVICE_MISMATCH setting.", extra={"student_id": str(student_id)})
            else:
                raise DeviceMismatchError()

        active_device.last_used_at = datetime.now(timezone.utc)
        await db.flush()

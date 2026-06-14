from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.jobstores.sqlalchemy import SQLAlchemyJobStore
from apscheduler.executors.pool import ThreadPoolExecutor

from app.core.config import get_settings
from app.services.scheduler.jobs import (
    daily_early_warning_job,
    hourly_fraud_digest_job,
    daily_attendance_threshold_job
)
from app.core.logging import get_logger

logger = get_logger("apas.scheduler")
settings = get_settings()

scheduler = AsyncIOScheduler()

def setup_scheduler():
    """Configures and starts the APScheduler instance."""
    # Note: We use in-memory store for now since APScheduler + Async SQLAlchemy has some complexity
    # and we only have static interval/cron jobs that are defined below.
    # The requirement said "APScheduler + PostgreSQL-backed NotificationQueue", 
    # meaning the Queue is in PG, not necessarily the job metadata, 
    # but we can configure SQLAlchemyJobStore if needed. For simplicity with Asyncpg, memory is safer.
    
    # Add jobs
    scheduler.add_job(
        daily_early_warning_job,
        'cron',
        hour=6,
        minute=0,
        id='daily_early_warning_job',
        replace_existing=True
    )
    
    scheduler.add_job(
        hourly_fraud_digest_job,
        'cron',
        minute=0,
        id='hourly_fraud_digest_job',
        replace_existing=True
    )
    
    scheduler.add_job(
        daily_attendance_threshold_job,
        'cron',
        hour=7,
        minute=0,
        id='daily_attendance_threshold_job',
        replace_existing=True
    )
    
    scheduler.start()
    logger.info("APScheduler started with 3 background jobs.")

def shutdown_scheduler():
    """Shuts down the APScheduler instance."""
    if scheduler.running:
        scheduler.shutdown()
        logger.info("APScheduler stopped.")

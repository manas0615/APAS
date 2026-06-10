#!/usr/bin/env python
import logging
import sys
import os

# Add the project root to the python path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from app.db.engine import async_session
from app.services.early_warning_service import EarlyWarningService

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

import asyncio

async def main():
    logger.info("Starting Early Warning Engine analysis...")
    async with async_session() as db:
        try:
            await EarlyWarningService.run_daily_analysis(db)
            logger.info("Early Warning Engine analysis completed successfully.")
        except Exception as e:
            logger.error(f"Error during Early Warning Engine analysis: {e}")
            await db.rollback()
            sys.exit(1)

if __name__ == "__main__":
    asyncio.run(main())

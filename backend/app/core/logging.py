"""
APAS Backend — Structured Logging Infrastructure

Configures structured JSON logging (production) or human-readable text logging
(development). All log output goes through Python's standard logging module.
"""

import logging
import sys

from pythonjsonlogger import json as json_logger

from app.core.config import get_settings


def setup_logging() -> None:
    """Configure the root logger based on application settings."""
    settings = get_settings()

    # Determine log level
    log_level = getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO)

    # Clear existing handlers on the root logger
    root_logger = logging.getLogger()
    root_logger.handlers.clear()

    # Create stream handler (stdout)
    handler = logging.StreamHandler(sys.stdout)
    handler.setLevel(log_level)

    if settings.LOG_FORMAT == "json":
        formatter = json_logger.JsonFormatter(
            fmt="%(asctime)s %(levelname)s %(name)s %(message)s",
            rename_fields={
                "asctime": "timestamp",
                "levelname": "level",
                "name": "logger",
            },
        )
    else:
        formatter = logging.Formatter(
            fmt="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
            datefmt="%Y-%m-%d %H:%M:%S",
        )

    handler.setFormatter(formatter)
    root_logger.addHandler(handler)
    root_logger.setLevel(log_level)

    # Silence noisy third-party loggers
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)
    logging.getLogger("sqlalchemy.engine").setLevel(
        logging.INFO if settings.DATABASE_ECHO else logging.WARNING
    )


def get_logger(name: str) -> logging.Logger:
    """Return a named logger for use in any module."""
    return logging.getLogger(name)

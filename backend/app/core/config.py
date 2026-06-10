"""
APAS Backend — Core Configuration

Centralized settings powered by pydantic-settings.
All config values are loaded from environment variables with sensible defaults.
"""

from functools import lru_cache
from typing import List

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application-wide settings loaded from environment / .env file."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # ── Application ────────────────────────────────────
    APP_NAME: str = "APAS"
    APP_VERSION: str = "0.1.0"
    DEBUG: bool = False
    DEBUG_ALLOW_DEVICE_MISMATCH: bool = False
    ENVIRONMENT: str = "production"  # development | staging | production
    STRICT_POLYGON_MODE: bool = True
    MAX_GPS_ACCURACY_METERS: float = 70.0

    # ── Server ─────────────────────────────────────────
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    # ── Database ───────────────────────────────────────
    DATABASE_URL: str = "postgresql+asyncpg://postgres:password@db:5432/apas_db"
    DATABASE_ECHO: bool = False

    # ── CORS ───────────────────────────────────────────
    CORS_ALLOWED_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:8081",
    ]

    # ── JWT Authentication ─────────────────────────────
    JWT_SECRET: str = "change_me_in_production"
    JWT_REFRESH_SECRET: str = "change_me_refresh_in_production"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    JWT_REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    JWT_ALGORITHM: str = "HS256"

    # ── Attendance Tokens (reserved — Phase 3) ─────────
    TOKEN_ROTATION_INTERVAL: int = 30
    TOKEN_EXPIRY_SECONDS: int = 30

    # ── Logging ────────────────────────────────────────
    LOG_LEVEL: str = "INFO"
    LOG_FORMAT: str = "json"  # json | text

    # ── Derived helpers ────────────────────────────────
    @property
    def is_development(self) -> bool:
        return self.ENVIRONMENT == "development"

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT == "production"

    @field_validator("CORS_ALLOWED_ORIGINS", mode="before")
    @classmethod
    def parse_cors_origins(cls, v):
        """Accept both a JSON list string and a Python list."""
        if isinstance(v, str):
            import json

            try:
                return json.loads(v)
            except json.JSONDecodeError:
                return [origin.strip() for origin in v.split(",")]
        return v


@lru_cache
def get_settings() -> Settings:
    """Return a cached singleton of application settings."""
    return Settings()

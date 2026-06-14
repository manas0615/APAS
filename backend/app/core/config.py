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
    MAX_REQUEST_BODY_SIZE: int = 10 * 1024 * 1024  # 10 MB limit
    APP_NAME: str = "APAS"
    APP_VERSION: str = "0.1.0"
    DEBUG: bool = False
    DEBUG_ALLOW_DEVICE_MISMATCH: bool = False
    ENVIRONMENT: str = "production"  # development | staging | production

    # ── Server ─────────────────────────────────────────
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    # ── Database ───────────────────────────────────────
    DATABASE_URL: str
    DATABASE_ECHO: bool = False

    # ── CORS ───────────────────────────────────────────
    CORS_ALLOWED_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:8081",
    ]

    # ── JWT Authentication ─────────────────────────────
    JWT_SECRET: str
    JWT_REFRESH_SECRET: str
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    JWT_REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    JWT_ALGORITHM: str = "HS256"

    # ── Attendance Tokens (reserved — Phase 3) ─────────
    TOKEN_ROTATION_INTERVAL: int = 30
    TOKEN_EXPIRY_SECONDS: int = 30

    # ── Logging ────────────────────────────────────────
    LOG_LEVEL: str = "INFO"
    LOG_FORMAT: str = "json"  # json | text

    # ── Sentry ─────────────────────────────────────────
    SENTRY_DSN: str | None = None

    # -- Alerting ---------------------------------------
    ALERT_WEBHOOK_URL: str | None = None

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
                return [origin.strip() for origin in v.split(",") if origin.strip()]
        return v

    @field_validator("JWT_SECRET", "JWT_REFRESH_SECRET")
    @classmethod
    def validate_secret_strength(cls, v: str, info) -> str:
        if len(v) < 32:
            raise ValueError(f"{info.field_name} must be at least 32 characters")
        if v.startswith("change_me") or "super_secure" in v:
            raise ValueError(f"{info.field_name} contains a weak or placeholder value")
        return v

    @field_validator("DATABASE_URL")
    @classmethod
    def validate_database_url(cls, v: str) -> str:
        if "postgres:password" in v or "CHANGE_ME_PASSWORD" in v:
            raise ValueError("DATABASE_URL contains an insecure default password")
        
        # Normalize postgres:// and postgresql:// to postgresql+asyncpg://
        if v.startswith("postgres://"):
            v = v.replace("postgres://", "postgresql+asyncpg://", 1)
        elif v.startswith("postgresql://") and not v.startswith("postgresql+asyncpg://"):
            v = v.replace("postgresql://", "postgresql+asyncpg://", 1)
            
        # Asyncpg does not support sslmode in the URL query string
        if "?sslmode=" in v:
            v = v.split("?sslmode=")[0]
        elif "&sslmode=" in v:
            # Very rare but handle just in case there are other query params
            v = v.replace("&sslmode=require", "").replace("&sslmode=prefer", "")
            
        return v


@lru_cache
def get_settings() -> Settings:
    """Return a cached singleton of application settings."""
    return Settings()

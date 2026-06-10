"""
APAS Backend — Common Pydantic Schemas

Shared base schemas and response wrappers used across the API.
"""

from datetime import datetime
from typing import Any, Generic, Optional, TypeVar
from uuid import UUID

from pydantic import BaseModel, ConfigDict

T = TypeVar("T")


class APASBase(BaseModel):
    """Base schema with shared ORM mode configuration."""

    model_config = ConfigDict(from_attributes=True)


class HealthResponse(BaseModel):
    """Response schema for health check endpoints."""

    status: str
    app: Optional[str] = None
    version: Optional[str] = None
    environment: Optional[str] = None
    database: Optional[str] = None
    timestamp: str


class APIResponse(BaseModel, Generic[T]):
    """Standard API response wrapper."""

    success: bool = True
    message: str = "OK"
    data: Optional[T] = None


class ErrorResponse(BaseModel):
    """Standard error response."""

    success: bool = False
    message: str
    detail: Optional[Any] = None


class PaginatedResponse(BaseModel, Generic[T]):
    """Paginated list response."""

    success: bool = True
    data: list[T]
    total: int
    page: int
    page_size: int
    total_pages: int

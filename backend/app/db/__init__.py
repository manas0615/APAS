"""
APAS — Database package.

Re-exports key database components for convenient imports:
    from app.db import Base, get_db, engine
"""

from app.db.engine import Base, engine
from app.db.session import get_db

__all__ = ["Base", "engine", "get_db"]

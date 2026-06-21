"""Merge multiple heads

Revision ID: f4653eef79c1
Revises: 213d47e22c1f, f2b3c4d5e6f7
Create Date: 2026-06-21 13:19:27.948391

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'f4653eef79c1'
down_revision: Union[str, None] = ('213d47e22c1f', 'f2b3c4d5e6f7')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass

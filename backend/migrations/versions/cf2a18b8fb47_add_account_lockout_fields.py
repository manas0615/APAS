"""Add account lockout fields

Revision ID: cf2a18b8fb47
Revises: b2b3b4b5b6b7
Create Date: 2026-06-11 02:49:57.280025

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'cf2a18b8fb47'
down_revision: Union[str, None] = 'b2b3b4b5b6b7'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('students', sa.Column('failed_login_attempts', sa.Integer(), server_default='0', nullable=False))
    op.add_column('students', sa.Column('locked_until', sa.DateTime(timezone=True), nullable=True))
    op.add_column('faculty', sa.Column('failed_login_attempts', sa.Integer(), server_default='0', nullable=False))
    op.add_column('faculty', sa.Column('locked_until', sa.DateTime(timezone=True), nullable=True))
    op.add_column('admins', sa.Column('failed_login_attempts', sa.Integer(), server_default='0', nullable=False))
    op.add_column('admins', sa.Column('locked_until', sa.DateTime(timezone=True), nullable=True))


def downgrade() -> None:
    op.drop_column('admins', 'locked_until')
    op.drop_column('admins', 'failed_login_attempts')
    op.drop_column('faculty', 'locked_until')
    op.drop_column('faculty', 'failed_login_attempts')
    op.drop_column('students', 'locked_until')
    op.drop_column('students', 'failed_login_attempts')

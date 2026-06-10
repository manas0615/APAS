"""Add performance indexes and token blocklist

Revision ID: b2b3b4b5b6b7
Revises: 0df784a92622
Create Date: 2026-06-01 18:22:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = 'b2b3b4b5b6b7'
down_revision: Union[str, None] = '0df784a92622'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Performance Indexes
    op.create_index(op.f('ix_attendance_records_marked_at'), 'attendance_records', ['marked_at'], unique=False)
    op.create_index(op.f('ix_fraud_logs_logged_at'), 'fraud_logs', ['logged_at'], unique=False)
    op.create_index(op.f('ix_attendance_sessions_started_at'), 'attendance_sessions', ['started_at'], unique=False)

    # 2. Token Blocklist Table
    op.create_table('token_blocklist',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('jti', sa.String(length=36), nullable=False),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_token_blocklist_jti'), 'token_blocklist', ['jti'], unique=True)
    op.create_index(op.f('ix_token_blocklist_expires_at'), 'token_blocklist', ['expires_at'], unique=False)


def downgrade() -> None:
    # 2. Token Blocklist Table
    op.drop_index(op.f('ix_token_blocklist_expires_at'), table_name='token_blocklist')
    op.drop_index(op.f('ix_token_blocklist_jti'), table_name='token_blocklist')
    op.drop_table('token_blocklist')

    # 1. Performance Indexes
    op.drop_index(op.f('ix_attendance_sessions_started_at'), table_name='attendance_sessions')
    op.drop_index(op.f('ix_fraud_logs_logged_at'), table_name='fraud_logs')
    op.drop_index(op.f('ix_attendance_records_marked_at'), table_name='attendance_records')

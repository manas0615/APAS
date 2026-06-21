"""Add StudentEnrollments and SubjectType

Revision ID: f2b3c4d5e6f7
Revises: 04a56d611381
Create Date: 2026-06-21 12:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'f2b3c4d5e6f7'
down_revision = '04a56d611381'  # Assumption based on latest
branch_labels = None
depends_on = None

def upgrade():
    # Create Enums manually only for ALTER TABLE
    op.execute("CREATE TYPE subjecttype_enum AS ENUM ('CORE', 'ELECTIVE', 'OPEN_ELECTIVE', 'HONORS', 'MINOR')")

    # 2. Alter subjects table
    op.add_column('subjects', sa.Column('subject_type', sa.Enum('CORE', 'ELECTIVE', 'OPEN_ELECTIVE', 'HONORS', 'MINOR', name='subjecttype_enum'), server_default='CORE', nullable=False))

    # 3. Create student_enrollments table
    op.create_table(
        'student_enrollments',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('student_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('students.id', ondelete='CASCADE'), nullable=False),
        sa.Column('subject_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('subjects.id', ondelete='CASCADE'), nullable=False),
        sa.Column('enrollment_type', sa.Enum('REGULAR', 'ELECTIVE', 'OPEN_ELECTIVE', 'HONORS', 'MINOR', 'BACKLOG', 'REPEATER', name='enrollmenttype_enum'), server_default='REGULAR', nullable=False),
        sa.Column('academic_year', sa.String(length=20), nullable=False),
        sa.Column('semester_at_enrollment', sa.Integer(), nullable=False),
        sa.Column('enrolled_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('is_active', sa.Boolean(), server_default='true', nullable=False),
        sa.Column('assigned_by', postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column('assigned_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('deactivated_by', postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column('deactivated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.UniqueConstraint('student_id', 'subject_id', 'academic_year', 'semester_at_enrollment', name='uq_student_subject_enrollment')
    )
    
    op.create_index(op.f('ix_student_enrollments_student_id'), 'student_enrollments', ['student_id'], unique=False)
    op.create_index(op.f('ix_student_enrollments_subject_id'), 'student_enrollments', ['subject_id'], unique=False)

def downgrade():
    op.drop_index(op.f('ix_student_enrollments_subject_id'), table_name='student_enrollments')
    op.drop_index(op.f('ix_student_enrollments_student_id'), table_name='student_enrollments')
    op.drop_table('student_enrollments')
    op.drop_column('subjects', 'subject_type')
    
    subject_type_enum = postgresql.ENUM('CORE', 'ELECTIVE', 'OPEN_ELECTIVE', 'HONORS', 'MINOR', name='subjecttype_enum')
    subject_type_enum.drop(op.get_bind(), checkfirst=True)
    
    enrollment_type_enum = postgresql.ENUM('REGULAR', 'ELECTIVE', 'OPEN_ELECTIVE', 'HONORS', 'MINOR', 'BACKLOG', 'REPEATER', name='enrollmenttype_enum')
    enrollment_type_enum.drop(op.get_bind(), checkfirst=True)

"""record each access change made through Centre, and who made it

Revision ID: 6746fbfd43b0
Revises: b0fae2b3c202
Create Date: 2026-12-04 11:39:01.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '6746fbfd43b0'
down_revision = 'b0fae2b3c202'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'access_audit',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('created_date', sa.DateTime(), nullable=False),
        sa.Column('actor', sa.String(length=100), nullable=False),
        sa.Column('action', sa.String(length=20), nullable=False),
        sa.Column('target_user', sa.String(length=100), nullable=False),
        sa.Column('app_name', sa.String(length=50), nullable=True),
        sa.Column('group_path', sa.String(length=200), nullable=True),
        sa.Column('access_request_id', sa.Integer(), nullable=True),
        sa.Column('succeeded', sa.Boolean(), nullable=False),
        sa.Column('detail', sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(['access_request_id'], ['access_requests.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_access_audit_target_user'), 'access_audit', ['target_user'], unique=False)
    op.create_index(op.f('ix_access_audit_access_request_id'), 'access_audit', ['access_request_id'], unique=False)


def downgrade():
    op.drop_index(op.f('ix_access_audit_access_request_id'), table_name='access_audit')
    op.drop_index(op.f('ix_access_audit_target_user'), table_name='access_audit')
    op.drop_table('access_audit')

"""Cache project favicon images."""
from alembic import op
import sqlalchemy as sa

revision = '0012_project_favicons'
down_revision = '0011_ai_traffic'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('projects', sa.Column('favicon_data', sa.Text(), nullable=True))
    op.add_column('projects', sa.Column('favicon_checked_at', sa.DateTime(timezone=True), nullable=True))


def downgrade():
    op.drop_column('projects', 'favicon_checked_at')
    op.drop_column('projects', 'favicon_data')

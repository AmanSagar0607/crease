"""Persist project favourites."""
from alembic import op
import sqlalchemy as sa

revision = '0013_project_favourites'
down_revision = '0012_project_favicons'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('projects', sa.Column('is_favorite', sa.Boolean(), nullable=False, server_default=sa.false()))


def downgrade():
    op.drop_column('projects', 'is_favorite')

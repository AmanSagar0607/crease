"""Owner-managed project API keys and secret-free audit events."""
from alembic import op
import sqlalchemy as sa
revision='0014_api_keys'
down_revision='0013_project_favourites'
branch_labels=None
depends_on=None

def upgrade():
    op.create_table('api_keys',
        sa.Column('id',sa.String(36),primary_key=True),
        sa.Column('project_id',sa.String(36),sa.ForeignKey('projects.id',ondelete='CASCADE'),nullable=False),
        sa.Column('name',sa.String(60),nullable=False),sa.Column('name_key',sa.String(120),nullable=False),
        sa.Column('prefix',sa.String(20),nullable=False),sa.Column('last4',sa.String(4),nullable=False),sa.Column('last8',sa.String(8),nullable=False),
        sa.Column('key_hash',sa.String(64),nullable=False,unique=True),sa.Column('scopes',sa.JSON(),nullable=False),
        sa.Column('permission',sa.String(16),nullable=False),sa.Column('project_ids',sa.JSON()),
        sa.Column('expires_at',sa.DateTime(timezone=True)),sa.Column('created_by',sa.String(255),nullable=False),sa.Column('created_at',sa.DateTime(timezone=True),nullable=False),
        sa.Column('revoked_at',sa.DateTime(timezone=True)),sa.Column('rotated_from',sa.String(36)),
        sa.Column('last_used_at',sa.DateTime(timezone=True)),sa.Column('last_used_meta',sa.JSON()),
        sa.UniqueConstraint('project_id','name_key',name='uq_api_key_project_name'))
    op.create_index('ix_api_keys_project_created','api_keys',['project_id','created_at','id'])
    op.create_table('api_key_audit',sa.Column('id',sa.String(36),primary_key=True),
        sa.Column('project_id',sa.String(36),sa.ForeignKey('projects.id',ondelete='CASCADE'),nullable=False),
        sa.Column('key_id',sa.String(36),nullable=False),sa.Column('actor',sa.String(255),nullable=False),
        sa.Column('action',sa.String(16),nullable=False),sa.Column('created_at',sa.DateTime(timezone=True),nullable=False))
    op.create_index('ix_api_key_audit_project','api_key_audit',['project_id','created_at'])

def downgrade():
    op.drop_table('api_key_audit');op.drop_table('api_keys')

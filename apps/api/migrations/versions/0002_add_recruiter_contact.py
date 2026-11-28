"""add recruiter contact fields to applications

Revision ID: 0002_add_recruiter_contact
Revises: 0001_initial_schema
Create Date: 2026-11-28 13:15:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0002_add_recruiter_contact"
down_revision: str | None = "0001_initial_schema"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("applications", sa.Column("recruiter_name", sa.String(length=150), nullable=True))
    op.add_column(
        "applications", sa.Column("recruiter_email", sa.String(length=255), nullable=True)
    )


def downgrade() -> None:
    op.drop_column("applications", "recruiter_email")
    op.drop_column("applications", "recruiter_name")

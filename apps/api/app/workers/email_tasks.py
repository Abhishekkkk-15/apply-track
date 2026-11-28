from typing import Any
from uuid import UUID

from sqlalchemy import select

from app.modules.integrations.gmail.client import HttpxGmailClient
from app.modules.integrations.gmail.service import sync_gmail_for_user
from app.modules.integrations.models import Integration
from app.shared.enums import IntegrationProvider, IntegrationStatus


async def sync_gmail(ctx: dict[str, Any], user_id: str) -> dict[str, int]:
    session_factory = ctx["session_factory"]
    client = HttpxGmailClient()
    async with session_factory() as db:
        return await sync_gmail_for_user(db, client, UUID(user_id))


async def renew_gmail_watch(ctx: dict[str, Any]) -> int:
    """Periodic task to check active Gmail integrations."""
    session_factory = ctx["session_factory"]
    async with session_factory() as db:
        rows = list(
            (
                await db.execute(
                    select(Integration.id).where(
                        Integration.provider == str(IntegrationProvider.GMAIL),
                        Integration.status == str(IntegrationStatus.CONNECTED),
                    )
                )
            )
            .scalars()
            .all()
        )
        return len(rows)

from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.integrations.google_sheets.client import HttpxGoogleSheetsClient
from app.modules.integrations.google_sheets.service import sync_application_row
from app.modules.integrations.models import SyncOutbox


async def handle_application_upserted_outbox(db: AsyncSession, row: SyncOutbox) -> None:
    """Outbox handler for application.upserted events."""
    app_id_raw = row.payload.get("application_id")
    if not app_id_raw:
        return
    client = HttpxGoogleSheetsClient()
    await sync_application_row(
        db,
        client,
        user_id=row.user_id,
        application_id=UUID(app_id_raw),
    )


async def sync_application_to_sheet(
    ctx: dict[str, Any], user_id: str, application_id: str
) -> bool:
    """ARQ task to synchronize a single application row to Google Sheets."""
    session_factory = ctx["session_factory"]
    client = HttpxGoogleSheetsClient()
    async with session_factory() as db:
        return await sync_application_row(
            db,
            client,
            user_id=UUID(user_id),
            application_id=UUID(application_id),
        )

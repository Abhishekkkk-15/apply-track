from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.models_base import utcnow
from app.modules.integrations.models import SyncOutbox


def enqueue_outbox_event(
    db: AsyncSession,
    *,
    user_id: UUID,
    event_type: str,
    aggregate_type: str,
    aggregate_id: UUID,
    payload: dict[str, Any],
) -> SyncOutbox:
    """Write a durable sync_outbox record inside the caller's active transaction."""
    record = SyncOutbox(
        user_id=user_id,
        event_type=event_type,
        aggregate_type=aggregate_type,
        aggregate_id=aggregate_id,
        payload=payload,
        status="pending",
        attempts=0,
        available_at=utcnow(),
    )
    db.add(record)
    return record

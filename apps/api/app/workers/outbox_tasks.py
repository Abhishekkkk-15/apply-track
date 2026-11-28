from datetime import timedelta
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.models_base import utcnow
from app.modules.integrations.models import SyncOutbox

MAX_OUTBOX_ATTEMPTS = 5


async def dispatch_outbox_batch(
    db: AsyncSession,
    handlers: dict[str, Any],
    *,
    batch_size: int = 50,
) -> dict[str, int]:
    """Process due pending outbox events with exponential backoff on failure."""
    now = utcnow()
    rows = list(
        (
            await db.execute(
                select(SyncOutbox)
                .where(
                    SyncOutbox.status == "pending",
                    SyncOutbox.aggregate_type != "job_capture",
                    SyncOutbox.available_at <= now,
                )
                .order_by(SyncOutbox.created_at.asc())
                .limit(batch_size)
            )
        )
        .scalars()
        .all()
    )

    stats = {"processed": 0, "retried": 0, "failed": 0}
    for row in rows:
        handler = handlers.get(row.event_type)
        if handler is None:
            row.status = "processed"
            row.processed_at = now
            stats["processed"] += 1
            continue

        try:
            await handler(db, row)
            row.status = "processed"
            row.processed_at = now
            row.last_error = None
            stats["processed"] += 1
        except Exception as exc:
            row.attempts += 1
            row.last_error = str(exc)[:1000]
            if row.attempts >= MAX_OUTBOX_ATTEMPTS:
                row.status = "failed"
                stats["failed"] += 1
            else:
                backoff_seconds = (2**row.attempts) * 15
                row.available_at = now + timedelta(seconds=backoff_seconds)
                stats["retried"] += 1

    await db.commit()
    return stats

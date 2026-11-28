from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.models_base import utcnow
from app.modules.reminders.models import FollowUpReminder


async def find_due_reminders(db: AsyncSession, limit: int = 100) -> list[FollowUpReminder]:
    """Return uncompleted reminders whose remind_at timestamp is due."""
    now = utcnow()
    stmt = (
        select(FollowUpReminder)
        .where(
            FollowUpReminder.completed_at.is_(None),
            FollowUpReminder.remind_at <= now,
        )
        .order_by(FollowUpReminder.remind_at.asc())
        .limit(limit)
    )
    return list((await db.execute(stmt)).scalars().all())


async def process_reminders(ctx: dict[str, Any]) -> int:
    session_factory = ctx["session_factory"]
    async with session_factory() as db:
        due = await find_due_reminders(db)
        return len(due)

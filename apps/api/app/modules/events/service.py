from datetime import datetime
from typing import Any
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.models_base import utcnow
from app.modules.events.models import ApplicationEvent
from app.shared.enums import ApplicationEventType, JobSource


def build_application_event(
    *,
    user_id: UUID,
    application_id: UUID,
    event_type: ApplicationEventType | str,
    title: str,
    source: JobSource | str,
    description: str | None = None,
    metadata: dict[str, Any] | None = None,
    occurred_at: datetime | None = None,
) -> ApplicationEvent:
    """Create an append-only ApplicationEvent ORM instance (caller controls transaction)."""
    return ApplicationEvent(
        user_id=user_id,
        application_id=application_id,
        event_type=str(event_type),
        title=title,
        description=description,
        source=str(source),
        event_metadata=metadata or {},
        occurred_at=occurred_at or utcnow(),
    )


async def list_application_events(
    db: AsyncSession, user_id: UUID, application_id: UUID
) -> list[ApplicationEvent]:
    """List chronological events for a user-owned application."""
    stmt = (
        select(ApplicationEvent)
        .where(
            ApplicationEvent.user_id == user_id,
            ApplicationEvent.application_id == application_id,
        )
        .order_by(ApplicationEvent.occurred_at.asc(), ApplicationEvent.created_at.asc())
    )
    return list((await db.execute(stmt)).scalars().all())

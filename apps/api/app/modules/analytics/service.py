from collections import defaultdict
from datetime import datetime
from typing import Literal
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.analytics.schemas import (
    OverviewAnalyticsResponse,
    RecentActivityItem,
    SourcePerformanceItem,
    TrendPoint,
)
from app.modules.applications.models import Application
from app.modules.events.models import ApplicationEvent
from app.shared.enums import ApplicationStatus

_TERMINAL_STATUSES = {
    ApplicationStatus.OFFER,
    ApplicationStatus.REJECTED,
    ApplicationStatus.WITHDRAWN,
    ApplicationStatus.NO_RESPONSE,
}
_RESPONSE_STATUSES = {
    ApplicationStatus.ASSESSMENT,
    ApplicationStatus.INTERVIEW,
    ApplicationStatus.OFFER,
    ApplicationStatus.REJECTED,
}


async def get_overview_analytics(
    db: AsyncSession, user_id: UUID
) -> OverviewAnalyticsResponse:
    """Compute user-scoped overview metrics and recent activity."""
    statuses = list(
        (
            await db.execute(
                select(Application.status).where(Application.user_id == user_id)
            )
        )
        .scalars()
        .all()
    )

    total = len(statuses)
    active = sum(
        1 for s in statuses if s not in _TERMINAL_STATUSES and s != ApplicationStatus.SAVED
    )
    interviews = sum(1 for s in statuses if s == ApplicationStatus.INTERVIEW)
    offers = sum(1 for s in statuses if s == ApplicationStatus.OFFER)
    rejections = sum(1 for s in statuses if s == ApplicationStatus.REJECTED)

    applied_or_beyond = [
        s
        for s in statuses
        if s not in {ApplicationStatus.INTERESTED, ApplicationStatus.SAVED}
    ]
    responded = sum(1 for s in applied_or_beyond if s in _RESPONSE_STATUSES)
    response_rate = round(responded / len(applied_or_beyond), 4) if applied_or_beyond else 0.0

    recent_events = list(
        (
            await db.execute(
                select(ApplicationEvent)
                .where(ApplicationEvent.user_id == user_id)
                .order_by(ApplicationEvent.occurred_at.desc())
                .limit(10)
            )
        )
        .scalars()
        .all()
    )

    return OverviewAnalyticsResponse(
        total_applications=total,
        active_applications=active,
        interviews=interviews,
        offers=offers,
        rejections=rejections,
        response_rate=response_rate,
        recent_activity=[
            RecentActivityItem(
                id=e.id,
                application_id=e.application_id,
                event_type=e.event_type,
                title=e.title,
                occurred_at=e.occurred_at,
            )
            for e in recent_events
        ],
    )


def _format_period(dt: datetime, granularity: Literal["day", "week", "month"]) -> str:
    if granularity == "day":
        return dt.strftime("%Y-%m-%d")
    if granularity == "month":
        return dt.strftime("%Y-%m")
    iso = dt.isocalendar()
    return f"{iso.year}-W{iso.week:02d}"


async def get_application_trends(
    db: AsyncSession,
    user_id: UUID,
    granularity: Literal["day", "week", "month"] = "week",
) -> list[TrendPoint]:
    """Group user's applications by day, ISO week, or month."""
    rows = list(
        (
            await db.execute(
                select(Application.applied_at, Application.created_at).where(
                    Application.user_id == user_id
                )
            )
        ).all()
    )
    counts: dict[str, int] = defaultdict(int)
    for applied_at, created_at in rows:
        dt = applied_at or created_at
        counts[_format_period(dt, granularity)] += 1
    return [TrendPoint(period=k, count=counts[k]) for k in sorted(counts)]


async def get_source_performance(
    db: AsyncSession, user_id: UUID
) -> list[SourcePerformanceItem]:
    """Compute application counts and response metrics grouped by source."""
    rows = list(
        (
            await db.execute(
                select(Application.source, Application.status).where(
                    Application.user_id == user_id
                )
            )
        ).all()
    )
    buckets: dict[str, list[str]] = defaultdict(list)
    for src, st in rows:
        buckets[src].append(st)

    items: list[SourcePerformanceItem] = []
    for src, statuses in sorted(buckets.items()):
        total = len(statuses)
        responses = sum(1 for s in statuses if s in _RESPONSE_STATUSES)
        interviews = sum(1 for s in statuses if s == ApplicationStatus.INTERVIEW)
        offers = sum(1 for s in statuses if s == ApplicationStatus.OFFER)
        items.append(
            SourcePerformanceItem(
                source=src,
                total=total,
                responses=responses,
                interviews=interviews,
                offers=offers,
                response_rate=round(responses / total, 4) if total else 0.0,
            )
        )
    return items

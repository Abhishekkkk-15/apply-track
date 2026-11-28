from datetime import datetime
from uuid import UUID

from pydantic import BaseModel


class RecentActivityItem(BaseModel):
    id: UUID
    application_id: UUID
    event_type: str
    title: str
    occurred_at: datetime


class OverviewAnalyticsResponse(BaseModel):
    total_applications: int
    active_applications: int
    interviews: int
    offers: int
    rejections: int
    response_rate: float
    recent_activity: list[RecentActivityItem]


class TrendPoint(BaseModel):
    period: str
    count: int


class SourcePerformanceItem(BaseModel):
    source: str
    total: int
    responses: int
    interviews: int
    offers: int
    response_rate: float

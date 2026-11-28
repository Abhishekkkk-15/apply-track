from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.analytics.schemas import (
    OverviewAnalyticsResponse,
    SourcePerformanceItem,
    TrendPoint,
)
from app.modules.analytics.service import (
    get_application_trends,
    get_overview_analytics,
    get_source_performance,
)
from app.modules.users.models import User

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/overview", response_model=OverviewAnalyticsResponse)
async def get_overview(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> OverviewAnalyticsResponse:
    return await get_overview_analytics(db, current_user.id)


@router.get("/application-trends", response_model=list[TrendPoint])
async def get_trends(
    granularity: Literal["day", "week", "month"] = Query(default="week"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[TrendPoint]:
    return await get_application_trends(db, current_user.id, granularity=granularity)


@router.get("/source-performance", response_model=list[SourcePerformanceItem])
async def get_sources(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[SourcePerformanceItem]:
    return await get_source_performance(db, current_user.id)

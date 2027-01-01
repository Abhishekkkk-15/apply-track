from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.applications.schemas import (
    ApplicationCreate,
    ApplicationDetailResponse,
    ApplicationListItem,
    ApplicationStatusHistoryItem,
    ApplicationUpdate,
)
from app.modules.applications.service import (
    add_manual_event,
    create_application,
    get_application_detail,
    get_events_for_application,
    get_status_history_for_application,
    list_applications,
    update_application,
)
from app.modules.events.schemas import ApplicationEventCreate, ApplicationEventResponse
from app.modules.reminders.schemas import ReminderCreate, ReminderResponse
from app.modules.reminders.service import create_reminder
from app.modules.users.models import User
from app.shared.pagination import PaginatedResponse, PaginationParams

router = APIRouter(prefix="/applications", tags=["applications"])


@router.post("", response_model=ApplicationDetailResponse, status_code=status.HTTP_201_CREATED)
async def post_application(
    payload: ApplicationCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ApplicationDetailResponse:
    return await create_application(db, current_user.id, payload)


@router.get("", response_model=PaginatedResponse[ApplicationListItem])
async def get_applications(
    search: str | None = Query(default=None),
    app_status: str | None = Query(default=None, alias="status"),
    company_id: UUID | None = Query(default=None),
    source: str | None = Query(default=None),
    applied_from: datetime | None = Query(default=None),
    applied_to: datetime | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    sort: str = Query(default="-last_activity_at"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> PaginatedResponse[ApplicationListItem]:
    return await list_applications(
        db,
        current_user.id,
        PaginationParams(page=page, page_size=page_size),
        search=search,
        app_status=app_status,
        company_id=company_id,
        source=source,
        applied_from=applied_from,
        applied_to=applied_to,
        sort=sort,
    )


@router.get("/{application_id}", response_model=ApplicationDetailResponse)
async def get_application(
    application_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ApplicationDetailResponse:
    return await get_application_detail(db, current_user.id, application_id)


@router.patch("/{application_id}", response_model=ApplicationDetailResponse)
async def patch_application(
    application_id: UUID,
    payload: ApplicationUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ApplicationDetailResponse:
    return await update_application(db, current_user.id, application_id, payload)


@router.get("/{application_id}/events", response_model=list[ApplicationEventResponse])
async def get_application_events(
    application_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[ApplicationEventResponse]:
    events = await get_events_for_application(db, current_user.id, application_id)
    return [ApplicationEventResponse.model_validate(e) for e in events]


@router.get(
    "/{application_id}/status-history",
    response_model=list[ApplicationStatusHistoryItem],
)
async def get_application_status_history(
    application_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[ApplicationStatusHistoryItem]:
    return await get_status_history_for_application(db, current_user.id, application_id)


@router.post(
    "/{application_id}/events",
    response_model=ApplicationEventResponse,
    status_code=status.HTTP_201_CREATED,
)
async def post_application_event(
    application_id: UUID,
    payload: ApplicationEventCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ApplicationEventResponse:
    event = await add_manual_event(db, current_user.id, application_id, payload)
    return ApplicationEventResponse.model_validate(event)


@router.post(
    "/{application_id}/reminders",
    response_model=ReminderResponse,
    status_code=status.HTTP_201_CREATED,
)
async def post_application_reminder(
    application_id: UUID,
    payload: ReminderCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ReminderResponse:
    reminder = await create_reminder(db, current_user.id, application_id, payload)
    return ReminderResponse.model_validate(reminder)

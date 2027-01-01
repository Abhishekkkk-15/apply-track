from datetime import datetime
from uuid import UUID

from fastapi import status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.models_base import utcnow
from app.modules.applications.models import Application
from app.modules.applications.schemas import (
    ApplicationCreate,
    ApplicationDetailResponse,
    ApplicationListItem,
    ApplicationStatusHistoryItem,
    ApplicationUpdate,
    CompanySummary,
    JobSummary,
)
from app.modules.companies.models import Company
from app.modules.events.models import ApplicationEvent
from app.modules.events.schemas import ApplicationEventCreate
from app.modules.events.service import build_application_event, list_application_events
from app.modules.integrations.outbox_service import enqueue_outbox_event
from app.modules.jobs.models import Job
from app.shared.enums import ApplicationEventType, ApplicationStatus, JobSource
from app.shared.exceptions import AppError
from app.shared.pagination import PaginatedResponse, PaginationParams


def _initial_event_for_status(app_status: str) -> tuple[ApplicationEventType, str]:
    if app_status == ApplicationStatus.APPLIED:
        return ApplicationEventType.APPLICATION_SUBMITTED, "Application submitted"
    if app_status == ApplicationStatus.SAVED:
        return ApplicationEventType.JOB_SAVED, "Job saved"
    return ApplicationEventType.STATUS_CHANGED, f"Application created ({app_status})"


async def _get_owned_application(
    db: AsyncSession, user_id: UUID, application_id: UUID, *, for_update: bool = False
) -> Application:
    stmt = select(Application).where(
        Application.id == application_id, Application.user_id == user_id
    )
    if for_update:
        stmt = stmt.with_for_update()
    app = (await db.execute(stmt)).scalar_one_or_none()
    if app is None:
        raise AppError(
            code="RESOURCE_NOT_FOUND",
            message="Application not found",
            status_code=status.HTTP_404_NOT_FOUND,
        )
    return app


async def _load_job_and_company(
    db: AsyncSession, user_id: UUID, job_id: UUID
) -> tuple[Job, Company | None]:
    row = (
        await db.execute(
            select(Job, Company)
            .outerjoin(Company, Job.company_id == Company.id)
            .where(Job.id == job_id, Job.user_id == user_id, Job.is_deleted.is_(False))
        )
    ).one_or_none()
    if row is None:
        raise AppError(
            code="RESOURCE_NOT_FOUND",
            message="Job not found",
            status_code=status.HTTP_404_NOT_FOUND,
        )
    return row[0], row[1]


def _to_detail_response(
    app: Application, job: Job, company: Company | None
) -> ApplicationDetailResponse:
    return ApplicationDetailResponse(
        id=app.id,
        job=JobSummary.model_validate(job),
        company=CompanySummary.model_validate(company) if company else None,
        status=app.status,
        source=app.source,
        applied_at=app.applied_at,
        follow_up_at=app.follow_up_at,
        recruiter_name=app.recruiter_name,
        recruiter_email=app.recruiter_email,
        last_activity_at=app.last_activity_at,
        created_at=app.created_at,
        updated_at=app.updated_at,
        external_reference=app.external_reference,
        notes=app.notes,
        job_description=job.description,
    )


async def create_application(
    db: AsyncSession, user_id: UUID, data: ApplicationCreate
) -> ApplicationDetailResponse:
    job, company = await _load_job_and_company(db, user_id, data.job_id)

    existing = (
        await db.execute(
            select(Application.id).where(
                Application.user_id == user_id, Application.job_id == job.id
            )
        )
    ).scalar_one_or_none()
    if existing is not None:
        raise AppError(
            code="DUPLICATE_APPLICATION",
            message="An application already exists for this job",
            status_code=status.HTTP_409_CONFLICT,
        )

    now = utcnow()
    applied_at = (
        data.applied_at
        if data.applied_at is not None
        else (now if data.status == ApplicationStatus.APPLIED else None)
    )
    app = Application(
        user_id=user_id,
        job_id=job.id,
        status=str(data.status),
        applied_at=applied_at,
        source=str(data.source),
        external_reference=data.external_reference,
        recruiter_name=data.recruiter_name,
        recruiter_email=data.recruiter_email,
        notes=data.notes,
        follow_up_at=data.follow_up_at,
        last_activity_at=now,
    )
    db.add(app)
    await db.flush()

    event_type, title = _initial_event_for_status(app.status)
    db.add(
        build_application_event(
            user_id=user_id,
            application_id=app.id,
            event_type=event_type,
            title=title,
            source=data.source,
            occurred_at=applied_at or now,
        )
    )
    enqueue_outbox_event(
        db,
        user_id=user_id,
        event_type="application.upserted",
        aggregate_type="application",
        aggregate_id=app.id,
        payload={"application_id": str(app.id)},
    )

    await db.commit()
    await db.refresh(app)
    return _to_detail_response(app, job, company)


async def list_applications(
    db: AsyncSession,
    user_id: UUID,
    pagination: PaginationParams,
    *,
    search: str | None = None,
    app_status: str | None = None,
    company_id: UUID | None = None,
    source: str | None = None,
    applied_from: datetime | None = None,
    applied_to: datetime | None = None,
    sort: str = "-last_activity_at",
) -> PaginatedResponse[ApplicationListItem]:
    filters = [Application.user_id == user_id]
    if app_status:
        filters.append(Application.status == app_status)
    if source:
        filters.append(Application.source == source)
    if company_id:
        filters.append(Job.company_id == company_id)
    if applied_from:
        filters.append(Application.applied_at >= applied_from)
    if applied_to:
        filters.append(Application.applied_at <= applied_to)
    if search:
        pattern = f"%{search.strip()}%"
        filters.append(or_(Job.title.ilike(pattern), Company.name.ilike(pattern)))

    count_stmt = (
        select(func.count())
        .select_from(Application)
        .join(Job, Application.job_id == Job.id)
        .outerjoin(Company, Job.company_id == Company.id)
        .where(*filters)
    )
    total = (await db.execute(count_stmt)).scalar_one()

    order_col = (
        Application.applied_at.desc()
        if sort == "-applied_at"
        else Application.last_activity_at.asc()
        if sort == "last_activity_at"
        else Application.last_activity_at.desc()
    )

    rows = (
        await db.execute(
            select(Application, Job, Company)
            .join(Job, Application.job_id == Job.id)
            .outerjoin(Company, Job.company_id == Company.id)
            .where(*filters)
            .order_by(order_col)
            .offset(pagination.offset)
            .limit(pagination.page_size)
        )
    ).all()

    items = [
        ApplicationListItem(
            id=app.id,
            job=JobSummary.model_validate(job),
            company=CompanySummary.model_validate(company) if company else None,
            status=app.status,
            source=app.source,
            applied_at=app.applied_at,
            follow_up_at=app.follow_up_at,
            recruiter_name=app.recruiter_name,
            recruiter_email=app.recruiter_email,
            notes=app.notes,
            last_activity_at=app.last_activity_at,
            created_at=app.created_at,
            updated_at=app.updated_at,
        )
        for app, job, company in rows
    ]
    return PaginatedResponse(
        items=items, total=total, page=pagination.page, page_size=pagination.page_size
    )


async def get_application_detail(
    db: AsyncSession, user_id: UUID, application_id: UUID
) -> ApplicationDetailResponse:
    row = (
        await db.execute(
            select(Application, Job, Company)
            .join(Job, Application.job_id == Job.id)
            .outerjoin(Company, Job.company_id == Company.id)
            .where(Application.id == application_id, Application.user_id == user_id)
        )
    ).one_or_none()
    if row is None:
        raise AppError(
            code="RESOURCE_NOT_FOUND",
            message="Application not found",
            status_code=status.HTTP_404_NOT_FOUND,
        )
    return _to_detail_response(row[0], row[1], row[2])


async def update_application(
    db: AsyncSession,
    user_id: UUID,
    application_id: UUID,
    data: ApplicationUpdate,
    *,
    event_source: JobSource | str = JobSource.MANUAL,
) -> ApplicationDetailResponse:
    app = await _get_owned_application(db, user_id, application_id, for_update=True)
    updates = data.model_dump(exclude_unset=True)
    now = utcnow()
    old_status = app.status

    if "status" in updates and updates["status"] is not None:
        new_status = str(updates["status"])
        app.status = new_status
        if new_status == ApplicationStatus.APPLIED and app.applied_at is None:
            app.applied_at = updates.get("applied_at") or now
        if new_status != old_status:
            db.add(
                build_application_event(
                    user_id=user_id,
                    application_id=app.id,
                    event_type=ApplicationEventType.STATUS_CHANGED,
                    title=f"Status changed from {old_status} to {new_status}",
                    description=updates.get("notes"),
                    source=event_source,
                    metadata={"from_status": old_status, "to_status": new_status},
                    occurred_at=now,
                )
            )

    for field in (
        "applied_at",
        "external_reference",
        "recruiter_name",
        "recruiter_email",
        "notes",
        "follow_up_at",
    ):
        if field in updates:
            setattr(app, field, updates[field])

    app.last_activity_at = now
    enqueue_outbox_event(
        db,
        user_id=user_id,
        event_type="application.upserted",
        aggregate_type="application",
        aggregate_id=app.id,
        payload={"application_id": str(app.id)},
    )

    await db.commit()
    return await get_application_detail(db, user_id, application_id)


async def get_events_for_application(
    db: AsyncSession, user_id: UUID, application_id: UUID
) -> list[ApplicationEvent]:
    await _get_owned_application(db, user_id, application_id)
    return await list_application_events(db, user_id, application_id)


async def get_status_history_for_application(
    db: AsyncSession, user_id: UUID, application_id: UUID
) -> list[ApplicationStatusHistoryItem]:
    await _get_owned_application(db, user_id, application_id)
    stmt = (
        select(ApplicationEvent)
        .where(
            ApplicationEvent.user_id == user_id,
            ApplicationEvent.application_id == application_id,
            ApplicationEvent.event_type == ApplicationEventType.STATUS_CHANGED,
        )
        .order_by(ApplicationEvent.occurred_at.desc(), ApplicationEvent.created_at.desc())
    )
    events = (await db.execute(stmt)).scalars().all()
    history: list[ApplicationStatusHistoryItem] = []
    for ev in events:
        meta = ev.event_metadata or {}
        from_status = meta.get("from_status")
        to_status = meta.get("to_status")
        if from_status is not None and to_status is not None:
            history.append(
                ApplicationStatusHistoryItem(
                    id=ev.id,
                    from_status=str(from_status),
                    to_status=str(to_status),
                    changed_at=ev.occurred_at,
                )
            )
    return history


async def add_manual_event(
    db: AsyncSession, user_id: UUID, application_id: UUID, data: ApplicationEventCreate
) -> ApplicationEvent:
    app = await _get_owned_application(db, user_id, application_id, for_update=True)
    now = utcnow()
    event = build_application_event(
        user_id=user_id,
        application_id=app.id,
        event_type=data.event_type,
        title=data.title,
        description=data.description,
        source=data.source,
        metadata=data.metadata,
        occurred_at=data.occurred_at or now,
    )
    app.last_activity_at = now
    db.add(event)
    await db.commit()
    await db.refresh(event)
    return event

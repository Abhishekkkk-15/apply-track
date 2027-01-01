from uuid import UUID

from fastapi import status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.models_base import utcnow
from app.modules.applications.models import Application
from app.modules.companies.service import get_company, get_or_create_company
from app.modules.events.service import build_application_event
from app.modules.integrations.models import SyncOutbox
from app.modules.integrations.outbox_service import enqueue_outbox_event
from app.modules.jobs.models import Job
from app.modules.jobs.schemas import JobCaptureRequest, JobCaptureResponse, JobCreate, JobUpdate
from app.modules.matching.job_matcher import find_matching_job
from app.modules.matching.normalizer import normalize_url
from app.shared.enums import ApplicationEventType, ApplicationStatus
from app.shared.exceptions import AppError
from app.shared.pagination import PaginatedResult, PaginationParams


async def create_job(db: AsyncSession, user_id: UUID, data: JobCreate) -> Job:
    company_id = data.company_id
    if company_id is not None:
        await get_company(db, user_id, company_id)
    elif data.company is not None:
        company = await get_or_create_company(
            db, user_id=user_id, name=data.company.name, website=data.company.website
        )
        company_id = company.id

    job = Job(
        user_id=user_id,
        company_id=company_id,
        title=data.title.strip(),
        description=data.description,
        location=data.location,
        workplace_type=data.workplace_type,
        employment_type=data.employment_type,
        salary_min=data.salary_min,
        salary_max=data.salary_max,
        salary_currency=data.salary_currency,
        job_url=data.job_url,
        normalized_url=normalize_url(data.job_url),
        external_job_id=data.external_job_id,
        source_platform=data.source_platform,
        source_type=str(data.source_type),
        posted_at=data.posted_at,
        extracted_data=data.extracted_data,
    )
    db.add(job)
    await db.commit()
    await db.refresh(job)
    return job


async def capture_job(
    db: AsyncSession, user_id: UUID, data: JobCaptureRequest
) -> JobCaptureResponse:
    """Idempotently capture a job from the extension or URL workflow."""
    capture_event_key = f"capture:{data.idempotency_key}"
    existing_capture = (
        await db.execute(
            select(SyncOutbox).where(
                SyncOutbox.user_id == user_id,
                SyncOutbox.aggregate_type == "job_capture",
                SyncOutbox.event_type == capture_event_key,
            )
        )
    ).scalar_one_or_none()

    if existing_capture is not None:
        app_id_raw = existing_capture.payload.get("application_id")
        return JobCaptureResponse(
            job_id=existing_capture.aggregate_id,
            application_id=UUID(app_id_raw) if app_id_raw else None,
            created=False,
            deduplicated=True,
        )

    company_id: UUID | None = None
    if data.job.company_name:
        company = await get_or_create_company(
            db,
            user_id=user_id,
            name=data.job.company_name,
            website=data.job.company_website,
        )
        company_id = company.id

    norm_url = normalize_url(data.page_url)
    existing_job = await find_matching_job(
        db,
        user_id=user_id,
        normalized_url=norm_url,
        external_job_id=data.job.external_job_id,
        source_platform=data.job.source_platform,
        company_id=company_id,
        title=data.job.title,
    )

    created = existing_job is None
    if existing_job is None:
        job = Job(
            user_id=user_id,
            company_id=company_id,
            title=data.job.title.strip(),
            description=data.job.description,
            location=data.job.location,
            workplace_type=data.job.workplace_type,
            employment_type=data.job.employment_type,
            salary_min=data.job.salary_min,
            salary_max=data.job.salary_max,
            salary_currency=data.job.salary_currency,
            job_url=data.page_url,
            normalized_url=norm_url,
            external_job_id=data.job.external_job_id,
            source_platform=data.job.source_platform,
            source_type=str(data.source),
        )
        db.add(job)
        await db.flush()
    else:
        job = existing_job
        if company_id and not job.company_id:
            job.company_id = company_id
        if data.job.description and not job.description:
            job.description = data.job.description
        if data.job.location and not job.location:
            job.location = data.job.location

    application_id: UUID | None = None
    existing_app = (
        await db.execute(
            select(Application)
            .where(Application.user_id == user_id, Application.job_id == job.id)
            .with_for_update()
        )
    ).scalar_one_or_none()

    now = utcnow()
    if data.action == "applied":
        if existing_app is None:
            application = Application(
                user_id=user_id,
                job_id=job.id,
                status=ApplicationStatus.APPLIED,
                applied_at=now,
                source=str(data.source),
                last_activity_at=now,
            )
            db.add(application)
            await db.flush()
            db.add(
                build_application_event(
                    user_id=user_id,
                    application_id=application.id,
                    event_type=ApplicationEventType.APPLICATION_SUBMITTED,
                    title="Application submitted",
                    source=data.source,
                    occurred_at=now,
                )
            )
            enqueue_outbox_event(
                db,
                user_id=user_id,
                event_type="application.upserted",
                aggregate_type="application",
                aggregate_id=application.id,
                payload={"application_id": str(application.id)},
            )
            application_id = application.id
        else:
            application_id = existing_app.id
            if existing_app.status != ApplicationStatus.APPLIED:
                old_status = existing_app.status
                existing_app.status = ApplicationStatus.APPLIED
                existing_app.applied_at = existing_app.applied_at or now
                existing_app.last_activity_at = now
                db.add(
                    build_application_event(
                        user_id=user_id,
                        application_id=existing_app.id,
                        event_type=ApplicationEventType.STATUS_CHANGED,
                        title=f"Status changed from {old_status} to {ApplicationStatus.APPLIED}",
                        source=data.source,
                        metadata={
                            "from_status": old_status,
                            "to_status": str(ApplicationStatus.APPLIED),
                        },
                        occurred_at=now,
                    )
                )
                db.add(
                    build_application_event(
                        user_id=user_id,
                        application_id=existing_app.id,
                        event_type=ApplicationEventType.APPLICATION_SUBMITTED,
                        title="Application marked as applied",
                        source=data.source,
                        occurred_at=now,
                    )
                )
                enqueue_outbox_event(
                    db,
                    user_id=user_id,
                    event_type="application.upserted",
                    aggregate_type="application",
                    aggregate_id=existing_app.id,
                    payload={"application_id": str(existing_app.id)},
                )
    elif existing_app is not None:
        application_id = existing_app.id

    enqueue_outbox_event(
        db,
        user_id=user_id,
        event_type=capture_event_key,
        aggregate_type="job_capture",
        aggregate_id=job.id,
        payload={
            "idempotency_key": data.idempotency_key,
            "job_id": str(job.id),
            "application_id": str(application_id) if application_id else None,
        },
    )

    await db.commit()
    return JobCaptureResponse(
        job_id=job.id,
        application_id=application_id,
        created=created,
        deduplicated=not created,
    )


async def list_jobs(
    db: AsyncSession,
    user_id: UUID,
    pagination: PaginationParams,
    *,
    search: str | None = None,
    company_id: UUID | None = None,
    source: str | None = None,
    unapplied_only: bool = False,
    sort: str = "-created_at",
) -> PaginatedResult[Job]:
    filters = [Job.user_id == user_id, Job.is_deleted.is_(False)]
    if search:
        filters.append(Job.title.ilike(f"%{search.strip()}%"))
    if company_id:
        filters.append(Job.company_id == company_id)
    if source:
        filters.append(Job.source_type == source)
    if unapplied_only:
        applied_job_ids = select(Application.job_id).where(Application.user_id == user_id)
        filters.append(Job.id.notin_(applied_job_ids))

    total = (
        await db.execute(select(func.count()).select_from(Job).where(*filters))
    ).scalar_one()

    order_col = Job.created_at.asc() if sort == "created_at" else Job.created_at.desc()
    rows = (
        (
            await db.execute(
                select(Job)
                .where(*filters)
                .order_by(order_col)
                .offset(pagination.offset)
                .limit(pagination.page_size)
            )
        )
        .scalars()
        .all()
    )
    return PaginatedResult(
        items=list(rows), total=total, page=pagination.page, page_size=pagination.page_size
    )


async def get_job(db: AsyncSession, user_id: UUID, job_id: UUID) -> Job:
    job = (
        await db.execute(
            select(Job).where(Job.id == job_id, Job.user_id == user_id, Job.is_deleted.is_(False))
        )
    ).scalar_one_or_none()
    if job is None:
        raise AppError(
            code="RESOURCE_NOT_FOUND",
            message="Job not found",
            status_code=status.HTTP_404_NOT_FOUND,
        )
    return job


async def update_job(db: AsyncSession, user_id: UUID, job_id: UUID, data: JobUpdate) -> Job:
    job = await get_job(db, user_id, job_id)
    updates = data.model_dump(exclude_unset=True)
    if "company_id" in updates and updates["company_id"] is not None:
        await get_company(db, user_id, updates["company_id"])
    if "job_url" in updates:
        job.job_url = updates["job_url"]
        job.normalized_url = normalize_url(updates["job_url"])
    for field in (
        "title",
        "company_id",
        "description",
        "location",
        "workplace_type",
        "employment_type",
        "salary_min",
        "salary_max",
        "salary_currency",
    ):
        if field in updates:
            val = updates[field]
            setattr(job, field, val.strip() if field == "title" and val else val)

    await db.commit()
    await db.refresh(job)
    return job


async def delete_job(db: AsyncSession, user_id: UUID, job_id: UUID) -> None:
    job = await get_job(db, user_id, job_id)
    has_app = (
        await db.execute(
            select(Application.id).where(
                Application.user_id == user_id, Application.job_id == job.id
            )
        )
    ).scalar_one_or_none()

    if has_app is not None:
        job.is_deleted = True
    else:
        await db.delete(job)
    await db.commit()

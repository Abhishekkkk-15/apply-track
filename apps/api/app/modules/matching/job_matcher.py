from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.jobs.models import Job
from app.modules.matching.normalizer import normalize_job_title


async def find_matching_job(
    db: AsyncSession,
    *,
    user_id: UUID,
    normalized_url: str | None,
    external_job_id: str | None,
    source_platform: str | None,
    company_id: UUID | None,
    title: str,
) -> Job | None:
    """Find an existing non-deleted job for the user using high-confidence signals only."""
    base_filter = (Job.user_id == user_id, Job.is_deleted.is_(False))

    if normalized_url:
        stmt = select(Job).where(*base_filter, Job.normalized_url == normalized_url)
        match = (await db.execute(stmt)).scalar_one_or_none()
        if match is not None:
            return match

    if external_job_id and source_platform:
        stmt = select(Job).where(
            *base_filter,
            Job.external_job_id == external_job_id,
            Job.source_platform == source_platform,
        )
        match = (await db.execute(stmt)).scalar_one_or_none()
        if match is not None:
            return match

    if company_id is not None and title.strip():
        norm_title = normalize_job_title(title)
        stmt = select(Job).where(
            *base_filter,
            Job.company_id == company_id,
            func.lower(func.trim(Job.title)) == norm_title,
        )
        match = (await db.execute(stmt)).scalar_one_or_none()
        if match is not None:
            return match

    return None

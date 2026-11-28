from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.jobs.schemas import (
    JobCaptureRequest,
    JobCaptureResponse,
    JobCreate,
    JobResponse,
    JobUpdate,
)
from app.modules.jobs.service import (
    capture_job,
    create_job,
    delete_job,
    get_job,
    list_jobs,
    update_job,
)
from app.modules.users.models import User
from app.shared.pagination import PaginatedResponse, PaginationParams

router = APIRouter(prefix="/jobs", tags=["jobs"])


@router.post("", response_model=JobResponse, status_code=status.HTTP_201_CREATED)
async def post_job(
    payload: JobCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> JobResponse:
    job = await create_job(db, current_user.id, payload)
    return JobResponse.model_validate(job)


@router.post("/capture", response_model=JobCaptureResponse)
async def post_capture_job(
    payload: JobCaptureRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> JobCaptureResponse:
    return await capture_job(db, current_user.id, payload)


@router.get("", response_model=PaginatedResponse[JobResponse])
async def get_jobs(
    search: str | None = Query(default=None),
    company_id: UUID | None = Query(default=None),
    source: str | None = Query(default=None),
    unapplied_only: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    sort: str = Query(default="-created_at"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> PaginatedResponse[JobResponse]:
    result = await list_jobs(
        db,
        current_user.id,
        PaginationParams(page=page, page_size=page_size),
        search=search,
        company_id=company_id,
        source=source,
        unapplied_only=unapplied_only,
        sort=sort,
    )
    return PaginatedResponse[JobResponse](
        items=[JobResponse.model_validate(item) for item in result.items],
        total=result.total,
        page=result.page,
        page_size=result.page_size,
    )


@router.get("/{job_id}", response_model=JobResponse)
async def get_job_detail(
    job_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> JobResponse:
    job = await get_job(db, current_user.id, job_id)
    return JobResponse.model_validate(job)


@router.patch("/{job_id}", response_model=JobResponse)
async def patch_job(
    job_id: UUID,
    payload: JobUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> JobResponse:
    job = await update_job(db, current_user.id, job_id, payload)
    return JobResponse.model_validate(job)


@router.delete("/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_job(
    job_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    await delete_job(db, current_user.id, job_id)

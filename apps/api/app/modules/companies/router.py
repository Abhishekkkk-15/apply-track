from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.companies.schemas import CompanyCreate, CompanyResponse, CompanyUpdate
from app.modules.companies.service import (
    create_company,
    get_company,
    list_companies,
    list_company_applications,
    update_company,
)
from app.modules.users.models import User
from app.shared.pagination import PaginatedResponse, PaginationParams

router = APIRouter(prefix="/companies", tags=["companies"])


@router.get("", response_model=PaginatedResponse[CompanyResponse])
async def get_companies(
    search: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> PaginatedResponse[CompanyResponse]:
    result = await list_companies(
        db, current_user.id, PaginationParams(page=page, page_size=page_size), search=search
    )
    return PaginatedResponse[CompanyResponse](
        items=[CompanyResponse.model_validate(item) for item in result.items],
        total=result.total,
        page=result.page,
        page_size=result.page_size,
    )


@router.post("", response_model=CompanyResponse, status_code=status.HTTP_201_CREATED)
async def post_company(
    payload: CompanyCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CompanyResponse:
    company = await create_company(db, current_user.id, payload)
    return CompanyResponse.model_validate(company)


@router.get("/{company_id}", response_model=CompanyResponse)
async def get_company_detail(
    company_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CompanyResponse:
    company = await get_company(db, current_user.id, company_id)
    return CompanyResponse.model_validate(company)


@router.patch("/{company_id}", response_model=CompanyResponse)
async def patch_company(
    company_id: UUID,
    payload: CompanyUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CompanyResponse:
    company = await update_company(db, current_user.id, company_id, payload)
    return CompanyResponse.model_validate(company)


@router.get("/{company_id}/applications")
async def get_company_applications(
    company_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[dict[str, str | None]]:
    apps = await list_company_applications(db, current_user.id, company_id)
    return [
        {
            "id": str(app.id),
            "job_id": str(app.job_id),
            "status": app.status,
            "applied_at": app.applied_at.isoformat() if app.applied_at else None,
            "last_activity_at": app.last_activity_at.isoformat(),
        }
        for app in apps
    ]

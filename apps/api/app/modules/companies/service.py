from uuid import UUID

from fastapi import status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.applications.models import Application
from app.modules.companies.models import Company
from app.modules.companies.schemas import CompanyCreate, CompanyUpdate
from app.modules.jobs.models import Job
from app.modules.matching.normalizer import extract_domain, normalize_company_name
from app.shared.exceptions import AppError
from app.shared.pagination import PaginatedResponse, PaginationParams


async def get_or_create_company(
    db: AsyncSession,
    *,
    user_id: UUID,
    name: str,
    website: str | None = None,
) -> Company:
    """Find an existing user-scoped company by normalized name/domain or create one."""
    norm_name = normalize_company_name(name)
    domain = extract_domain(website)

    stmt = select(Company).where(
        Company.user_id == user_id, Company.normalized_name == norm_name
    )
    existing = (await db.execute(stmt)).scalar_one_or_none()
    if existing is not None:
        if website and not existing.website:
            existing.website = website
            existing.domain = domain
        return existing

    company = Company(
        user_id=user_id,
        name=name.strip(),
        normalized_name=norm_name,
        website=website,
        domain=domain,
    )
    db.add(company)
    await db.flush()
    return company


async def create_company(db: AsyncSession, user_id: UUID, data: CompanyCreate) -> Company:
    company = Company(
        user_id=user_id,
        name=data.name.strip(),
        normalized_name=normalize_company_name(data.name),
        website=data.website,
        domain=extract_domain(data.website),
        description=data.description,
        industry=data.industry,
        location=data.location,
        linkedin_url=data.linkedin_url,
    )
    db.add(company)
    await db.commit()
    await db.refresh(company)
    return company


async def list_companies(
    db: AsyncSession,
    user_id: UUID,
    pagination: PaginationParams,
    search: str | None = None,
) -> PaginatedResponse[Company]:
    filters = [Company.user_id == user_id]
    if search:
        pattern = f"%{search.strip()}%"
        filters.append(Company.name.ilike(pattern))

    total = (
        await db.execute(select(func.count()).select_from(Company).where(*filters))
    ).scalar_one()

    rows = (
        (
            await db.execute(
                select(Company)
                .where(*filters)
                .order_by(Company.name.asc())
                .offset(pagination.offset)
                .limit(pagination.page_size)
            )
        )
        .scalars()
        .all()
    )
    return PaginatedResponse(
        items=list(rows),
        total=total,
        page=pagination.page,
        page_size=pagination.page_size,
    )


async def get_company(db: AsyncSession, user_id: UUID, company_id: UUID) -> Company:
    company = (
        await db.execute(
            select(Company).where(Company.id == company_id, Company.user_id == user_id)
        )
    ).scalar_one_or_none()
    if company is None:
        raise AppError(
            code="RESOURCE_NOT_FOUND",
            message="Company not found",
            status_code=status.HTTP_404_NOT_FOUND,
        )
    return company


async def update_company(
    db: AsyncSession, user_id: UUID, company_id: UUID, data: CompanyUpdate
) -> Company:
    company = await get_company(db, user_id, company_id)
    updates = data.model_dump(exclude_unset=True)
    if "name" in updates and updates["name"] is not None:
        company.name = updates["name"].strip()
        company.normalized_name = normalize_company_name(company.name)
    if "website" in updates:
        company.website = updates["website"]
        company.domain = extract_domain(updates["website"])
    for field in ("description", "industry", "location", "linkedin_url"):
        if field in updates:
            setattr(company, field, updates[field])

    await db.commit()
    await db.refresh(company)
    return company


async def list_company_applications(
    db: AsyncSession, user_id: UUID, company_id: UUID
) -> list[Application]:
    await get_company(db, user_id, company_id)
    stmt = (
        select(Application)
        .join(Job, Application.job_id == Job.id)
        .where(Application.user_id == user_id, Job.company_id == company_id)
        .order_by(Application.last_activity_at.desc())
    )
    return list((await db.execute(stmt)).scalars().all())

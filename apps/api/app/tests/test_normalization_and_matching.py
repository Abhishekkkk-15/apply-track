from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.companies.models import Company
from app.modules.jobs.models import Job
from app.modules.matching.job_matcher import find_matching_job
from app.modules.matching.normalizer import (
    extract_domain,
    normalize_company_name,
    normalize_url,
)
from app.modules.users.models import User
from app.shared.enums import JobSource


def test_normalize_url_strips_tracking_and_preserves_job_id() -> None:
    raw = "HTTPS://Boards.Greenhouse.io/acme/jobs/12345/?utm_source=linkedin&gh_jid=9988&fbclid=abc#apply"
    assert normalize_url(raw) == "https://boards.greenhouse.io/acme/jobs/12345?gh_jid=9988"


def test_normalize_company_name_strips_legal_suffixes() -> None:
    assert normalize_company_name("Example Technologies Pvt Ltd") == "example technologies"
    assert normalize_company_name("Acme, Inc.") == "acme"


def test_extract_domain_strips_www() -> None:
    assert extract_domain("https://www.Example.com/careers") == "example.com"


async def test_find_matching_job_matches_url_and_does_not_merge_company_only(
    db_session: AsyncSession,
) -> None:
    user = User(email="matcher@example.com", name="Matcher")
    db_session.add(user)
    await db_session.flush()

    company = Company(
        user_id=user.id,
        name="Example Corp",
        normalized_name="example",
    )
    db_session.add(company)
    await db_session.flush()

    job = Job(
        user_id=user.id,
        company_id=company.id,
        title="Backend Engineer",
        job_url="https://example.com/jobs/1",
        normalized_url="https://example.com/jobs/1",
        source_type=JobSource.MANUAL,
    )
    db_session.add(job)
    await db_session.commit()

    by_url = await find_matching_job(
        db_session,
        user_id=user.id,
        normalized_url="https://example.com/jobs/1",
        external_job_id=None,
        source_platform=None,
        company_id=None,
        title="Different Title",
    )
    assert by_url is not None and by_url.id == job.id

    different_role_same_company = await find_matching_job(
        db_session,
        user_id=user.id,
        normalized_url=None,
        external_job_id=None,
        source_platform=None,
        company_id=company.id,
        title="Frontend Engineer",
    )
    assert different_role_same_company is None

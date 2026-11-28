from dataclasses import dataclass
from decimal import Decimal
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.applications.models import Application
from app.modules.companies.models import Company
from app.modules.integrations.gmail.parser import ParsedEmail
from app.modules.integrations.models import EmailRecord
from app.modules.jobs.models import Job
from app.modules.matching.normalizer import normalize_job_title, normalize_url

AUTO_MATCH_THRESHOLD = Decimal("0.800")


@dataclass(slots=True)
class EmailMatchResult:
    application_id: UUID | None
    confidence: Decimal
    reason: str


async def match_email_to_application(
    db: AsyncSession,
    user_id: UUID,
    parsed: ParsedEmail,
) -> EmailMatchResult:
    """Match an email to a user's application using confidence-ranked signals."""
    # 1. Exact normalized job URL
    for raw_url in parsed.urls:
        norm = normalize_url(raw_url)
        if not norm:
            continue
        app_id = (
            await db.execute(
                select(Application.id)
                .join(Job, Application.job_id == Job.id)
                .where(
                    Application.user_id == user_id,
                    Job.normalized_url == norm,
                    Job.is_deleted.is_(False),
                )
            )
        ).scalar_one_or_none()
        if app_id is not None:
            return EmailMatchResult(
                application_id=app_id, confidence=Decimal("0.980"), reason="exact_job_url"
            )

    # 2. Email thread history
    if parsed.gmail_thread_id:
        prev_app_id = (
            await db.execute(
                select(EmailRecord.matched_application_id).where(
                    EmailRecord.user_id == user_id,
                    EmailRecord.gmail_thread_id == parsed.gmail_thread_id,
                    EmailRecord.matched_application_id.is_not(None),
                )
            )
        ).scalar_one_or_none()
        if prev_app_id is not None:
            return EmailMatchResult(
                application_id=prev_app_id, confidence=Decimal("0.900"), reason="thread_history"
            )

    # 3. Exact company domain + job title appearing in subject/snippet
    text = f"{parsed.subject or ''} {parsed.snippet}".lower()
    rows = (
        await db.execute(
            select(Application.id, Job.title, Company.name, Company.domain)
            .join(Job, Application.job_id == Job.id)
            .outerjoin(Company, Job.company_id == Company.id)
            .where(Application.user_id == user_id, Job.is_deleted.is_(False))
        )
    ).all()

    domain_title_matches: list[UUID] = []
    name_title_matches: list[UUID] = []
    company_only_matches: list[UUID] = []

    for app_id, job_title, company_name, company_domain in rows:
        title_match = bool(job_title and normalize_job_title(job_title) in text)
        domain_match = bool(parsed.sender_domain and company_domain == parsed.sender_domain)
        name_match = bool(company_name and company_name.lower() in text)

        if domain_match and title_match:
            domain_title_matches.append(app_id)
        elif name_match and title_match:
            name_title_matches.append(app_id)
        elif domain_match or name_match:
            company_only_matches.append(app_id)

    if len(domain_title_matches) == 1:
        return EmailMatchResult(
            application_id=domain_title_matches[0],
            confidence=Decimal("0.920"),
            reason="domain_and_title",
        )
    if len(name_title_matches) == 1:
        return EmailMatchResult(
            application_id=name_title_matches[0],
            confidence=Decimal("0.850"),
            reason="company_and_title",
        )

    # Never auto-match on company name/domain alone; route to review queue.
    if company_only_matches or len(domain_title_matches) > 1 or len(name_title_matches) > 1:
        return EmailMatchResult(
            application_id=None, confidence=Decimal("0.500"), reason="ambiguous_company_match"
        )

    return EmailMatchResult(application_id=None, confidence=Decimal("0.000"), reason="unmatched")

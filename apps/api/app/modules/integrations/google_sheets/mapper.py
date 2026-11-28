from app.modules.applications.models import Application
from app.modules.companies.models import Company
from app.modules.jobs.models import Job

SHEET_HEADERS: list[str] = [
    "Application ID",
    "Company Name",
    "Role / Position",
    "Location / Work Mode",
    "Application Date",
    "Status",
    "Job Posting URL",
    "Salary Range / Compensation",
    "Recruiter / Contact Person & Email",
    "Referral / Source",
    "Follow-up Date",
    "Notes / Next Steps",
]


def _format_location_work_mode(job: Job) -> str:
    parts = [p for p in (job.location, job.workplace_type) if p]
    return " / ".join(parts)


def _format_salary(job: Job) -> str:
    if job.salary_min is None and job.salary_max is None:
        return ""
    currency = f"{job.salary_currency} " if job.salary_currency else ""
    if job.salary_min is not None and job.salary_max is not None:
        return f"{currency}{job.salary_min} - {job.salary_max}"
    val = job.salary_min if job.salary_min is not None else job.salary_max
    return f"{currency}{val}"


def _format_recruiter(app: Application) -> str:
    if app.recruiter_name and app.recruiter_email:
        return f"{app.recruiter_name} ({app.recruiter_email})"
    return app.recruiter_name or app.recruiter_email or ""


def map_application_to_row(
    app: Application, job: Job, company: Company | None
) -> list[str]:
    """Map an application + job + company to the 12-column spreadsheet row."""
    return [
        str(app.id),
        company.name if company else "",
        job.title,
        _format_location_work_mode(job),
        app.applied_at.isoformat() if app.applied_at else "",
        app.status,
        job.job_url or "",
        _format_salary(job),
        _format_recruiter(app),
        app.external_reference or app.source,
        app.follow_up_at.isoformat() if app.follow_up_at else "",
        app.notes or "",
    ]


def reconcile_row_index(existing_rows: list[list[str]], application_id: str) -> int | None:
    """Return 1-based row index matching stable Application ID in column A, or None."""
    for idx, row in enumerate(existing_rows, start=1):
        if row and row[0].strip() == application_id:
            return idx
    return None

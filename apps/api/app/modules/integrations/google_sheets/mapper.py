from app.modules.applications.models import Application
from app.modules.companies.models import Company
from app.modules.jobs.models import Job

SHEET_HEADERS: list[str] = [
    "Application ID",
    "Company",
    "Role",
    "Job URL",
    "Location",
    "Status",
    "Applied Date",
    "Source",
    "Last Activity",
    "Notes",
    "Updated At",
]


def map_application_to_row(
    app: Application, job: Job, company: Company | None
) -> list[str]:
    """Map an application + job + company to the canonical 11-column spreadsheet row."""
    return [
        str(app.id),
        company.name if company else "",
        job.title,
        job.job_url or "",
        job.location or "",
        app.status,
        app.applied_at.isoformat() if app.applied_at else "",
        app.source,
        app.last_activity_at.isoformat(),
        app.notes or "",
        app.updated_at.isoformat(),
    ]


def reconcile_row_index(existing_rows: list[list[str]], application_id: str) -> int | None:
    """Return 1-based row index matching stable Application ID in column A, or None."""
    for idx, row in enumerate(existing_rows, start=1):
        if row and row[0].strip() == application_id:
            return idx
    return None

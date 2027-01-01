from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from app.shared.enums import ApplicationStatus, JobSource


class ApplicationCreate(BaseModel):
    job_id: UUID
    status: ApplicationStatus = ApplicationStatus.APPLIED
    applied_at: datetime | None = None
    source: JobSource = JobSource.MANUAL
    external_reference: str | None = None
    recruiter_name: str | None = None
    recruiter_email: str | None = None
    notes: str | None = None
    follow_up_at: datetime | None = None


class ApplicationUpdate(BaseModel):
    status: ApplicationStatus | None = None
    applied_at: datetime | None = None
    external_reference: str | None = None
    recruiter_name: str | None = None
    recruiter_email: str | None = None
    notes: str | None = None
    follow_up_at: datetime | None = None


class JobSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str
    job_url: str | None = None
    location: str | None = None
    workplace_type: str | None = None
    salary_min: Decimal | None = None
    salary_max: Decimal | None = None
    salary_currency: str | None = None


class CompanySummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    website: str | None = None


class ApplicationListItem(BaseModel):
    id: UUID
    job: JobSummary
    company: CompanySummary | None
    status: str
    source: str
    applied_at: datetime | None
    follow_up_at: datetime | None
    recruiter_name: str | None = None
    recruiter_email: str | None = None
    notes: str | None = None
    last_activity_at: datetime
    created_at: datetime
    updated_at: datetime


class ApplicationDetailResponse(ApplicationListItem):
    external_reference: str | None
    job_description: str | None = None


class ApplicationStatusHistoryItem(BaseModel):
    id: UUID
    from_status: str
    to_status: str
    changed_at: datetime

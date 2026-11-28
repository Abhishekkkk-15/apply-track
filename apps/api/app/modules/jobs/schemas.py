from datetime import datetime
from decimal import Decimal
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.shared.enums import JobSource


class CompanyInlineInput(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    website: str | None = None


class JobCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    company_id: UUID | None = None
    company: CompanyInlineInput | None = None
    description: str | None = None
    location: str | None = Field(default=None, max_length=255)
    workplace_type: str | None = Field(default=None, max_length=30)
    employment_type: str | None = Field(default=None, max_length=50)
    salary_min: Decimal | None = None
    salary_max: Decimal | None = None
    salary_currency: str | None = Field(default=None, max_length=10)
    job_url: str | None = None
    external_job_id: str | None = Field(default=None, max_length=255)
    source_platform: str | None = Field(default=None, max_length=100)
    source_type: JobSource = JobSource.MANUAL
    posted_at: datetime | None = None
    extracted_data: dict[str, Any] = Field(default_factory=dict)


class JobUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    company_id: UUID | None = None
    description: str | None = None
    location: str | None = Field(default=None, max_length=255)
    workplace_type: str | None = Field(default=None, max_length=30)
    employment_type: str | None = Field(default=None, max_length=50)
    salary_min: Decimal | None = None
    salary_max: Decimal | None = None
    salary_currency: str | None = Field(default=None, max_length=10)
    job_url: str | None = None


class JobResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    company_id: UUID | None
    title: str
    description: str | None
    location: str | None
    workplace_type: str | None
    employment_type: str | None
    salary_min: Decimal | None
    salary_max: Decimal | None
    salary_currency: str | None
    job_url: str | None
    normalized_url: str | None
    external_job_id: str | None
    source_platform: str | None
    source_type: str
    posted_at: datetime | None
    created_at: datetime
    updated_at: datetime


class CaptureJobPayload(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    company_name: str | None = Field(default=None, max_length=255)
    company_website: str | None = None
    location: str | None = Field(default=None, max_length=255)
    description: str | None = None
    workplace_type: str | None = Field(default=None, max_length=30)
    employment_type: str | None = Field(default=None, max_length=50)
    salary_min: Decimal | None = None
    salary_max: Decimal | None = None
    salary_currency: str | None = Field(default=None, max_length=10)
    external_job_id: str | None = Field(default=None, max_length=255)
    source_platform: str | None = Field(default=None, max_length=100)


class JobCaptureRequest(BaseModel):
    idempotency_key: str = Field(min_length=1, max_length=90)
    source: JobSource = JobSource.BROWSER_EXTENSION
    action: Literal["save", "applied"] = "save"
    page_url: str
    job: CaptureJobPayload


class JobCaptureResponse(BaseModel):
    job_id: UUID
    application_id: UUID | None
    created: bool
    deduplicated: bool

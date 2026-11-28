from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class CompanyCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    website: str | None = None
    description: str | None = None
    industry: str | None = Field(default=None, max_length=150)
    location: str | None = Field(default=None, max_length=255)
    linkedin_url: str | None = None


class CompanyUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    website: str | None = None
    description: str | None = None
    industry: str | None = Field(default=None, max_length=150)
    location: str | None = Field(default=None, max_length=255)
    linkedin_url: str | None = None


class CompanyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    normalized_name: str
    website: str | None
    domain: str | None
    description: str | None
    industry: str | None
    location: str | None
    linkedin_url: str | None
    created_at: datetime
    updated_at: datetime

from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.shared.enums import ApplicationEventType, JobSource


class ApplicationEventCreate(BaseModel):
    event_type: ApplicationEventType
    title: str = Field(min_length=1, max_length=255)
    description: str | None = None
    source: JobSource = JobSource.MANUAL
    metadata: dict[str, Any] = Field(default_factory=dict)
    occurred_at: datetime | None = None


class ApplicationEventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    application_id: UUID
    event_type: str
    title: str
    description: str | None
    source: str
    event_metadata: dict[str, Any]
    occurred_at: datetime
    created_at: datetime

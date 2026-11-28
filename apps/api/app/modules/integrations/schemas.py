from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class IntegrationSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID | None = None
    provider: str
    status: str
    external_account_id: str | None = None
    settings: dict[str, Any] = {}
    last_synced_at: datetime | None = None
    last_error: str | None = None

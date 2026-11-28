from datetime import datetime
from decimal import Decimal
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class GmailConnectResponse(BaseModel):
    authorization_url: str


class EmailRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    gmail_message_id: str
    gmail_thread_id: str | None
    sender: str | None
    subject: str | None
    received_at: datetime | None
    detected_type: str | None
    matched_application_id: UUID | None
    confidence: Decimal | None
    review_status: str
    extracted_data: dict[str, Any]
    created_at: datetime


class EmailMatchRequest(BaseModel):
    application_id: UUID
    confirm: bool = True


class PubSubPushPayload(BaseModel):
    message: dict[str, Any]
    subscription: str | None = None

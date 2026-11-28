from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.integrations.gmail.schemas import EmailMatchRequest, EmailRecordResponse
from app.modules.integrations.gmail.service import (
    confirm_email_match,
    ignore_email_record,
    list_review_emails,
)
from app.modules.users.models import User

router = APIRouter(prefix="/emails", tags=["emails"])


@router.get("/review", response_model=list[EmailRecordResponse])
async def get_review_emails(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[EmailRecordResponse]:
    rows = await list_review_emails(db, current_user.id)
    return [EmailRecordResponse.model_validate(r) for r in rows]


@router.post("/{email_id}/match", response_model=EmailRecordResponse)
async def post_match_email(
    email_id: UUID,
    payload: EmailMatchRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> EmailRecordResponse:
    record = await confirm_email_match(
        db,
        current_user.id,
        email_id,
        payload.application_id,
        confirm_status=payload.confirm,
    )
    return EmailRecordResponse.model_validate(record)


@router.post("/{email_id}/ignore", response_model=EmailRecordResponse)
async def post_ignore_email(
    email_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> EmailRecordResponse:
    record = await ignore_email_record(db, current_user.id, email_id)
    return EmailRecordResponse.model_validate(record)

from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.reminders.schemas import ReminderResponse
from app.modules.reminders.service import complete_reminder, list_upcoming_reminders
from app.modules.users.models import User

router = APIRouter(prefix="/reminders", tags=["reminders"])


@router.get("", response_model=list[ReminderResponse])
async def get_reminders(
    limit: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[ReminderResponse]:
    reminders = await list_upcoming_reminders(db, current_user.id, limit=limit)
    return [ReminderResponse.model_validate(r) for r in reminders]


@router.post("/{reminder_id}/complete", response_model=ReminderResponse)
async def post_complete_reminder(
    reminder_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ReminderResponse:
    reminder = await complete_reminder(db, current_user.id, reminder_id)
    return ReminderResponse.model_validate(reminder)

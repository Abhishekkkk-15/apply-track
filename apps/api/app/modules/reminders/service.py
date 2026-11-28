from uuid import UUID

from fastapi import status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.models_base import utcnow
from app.modules.applications.models import Application
from app.modules.reminders.models import FollowUpReminder
from app.modules.reminders.schemas import ReminderCreate
from app.shared.exceptions import AppError


async def create_reminder(
    db: AsyncSession, user_id: UUID, application_id: UUID, data: ReminderCreate
) -> FollowUpReminder:
    app = (
        await db.execute(
            select(Application).where(
                Application.id == application_id, Application.user_id == user_id
            )
        )
    ).scalar_one_or_none()
    if app is None:
        raise AppError(
            code="RESOURCE_NOT_FOUND",
            message="Application not found",
            status_code=status.HTTP_404_NOT_FOUND,
        )

    reminder = FollowUpReminder(
        user_id=user_id,
        application_id=application_id,
        title=data.title.strip(),
        remind_at=data.remind_at,
    )
    app.follow_up_at = data.remind_at
    db.add(reminder)
    await db.commit()
    await db.refresh(reminder)
    return reminder


async def list_upcoming_reminders(
    db: AsyncSession, user_id: UUID, limit: int = 20
) -> list[FollowUpReminder]:
    stmt = (
        select(FollowUpReminder)
        .where(
            FollowUpReminder.user_id == user_id,
            FollowUpReminder.completed_at.is_(None),
        )
        .order_by(FollowUpReminder.remind_at.asc())
        .limit(limit)
    )
    return list((await db.execute(stmt)).scalars().all())


async def complete_reminder(
    db: AsyncSession, user_id: UUID, reminder_id: UUID
) -> FollowUpReminder:
    reminder = (
        await db.execute(
            select(FollowUpReminder).where(
                FollowUpReminder.id == reminder_id,
                FollowUpReminder.user_id == user_id,
            )
        )
    ).scalar_one_or_none()
    if reminder is None:
        raise AppError(
            code="RESOURCE_NOT_FOUND",
            message="Reminder not found",
            status_code=status.HTTP_404_NOT_FOUND,
        )
    reminder.completed_at = utcnow()
    await db.commit()
    await db.refresh(reminder)
    return reminder

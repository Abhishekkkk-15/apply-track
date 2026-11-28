from datetime import timedelta

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.models_base import utcnow
from app.modules.applications.models import Application
from app.modules.jobs.models import Job
from app.modules.reminders.models import FollowUpReminder
from app.modules.users.models import User
from app.shared.enums import ApplicationStatus, JobSource
from app.workers.reminder_tasks import find_due_reminders


async def test_find_due_reminders_filters_future_and_completed(
    db_session: AsyncSession,
) -> None:
    user = User(email="rem@example.com", name="Rem")
    db_session.add(user)
    await db_session.flush()

    job = Job(user_id=user.id, title="Role", source_type=JobSource.MANUAL)
    db_session.add(job)
    await db_session.flush()

    app = Application(
        user_id=user.id,
        job_id=job.id,
        status=ApplicationStatus.APPLIED,
        source=JobSource.MANUAL,
    )
    db_session.add(app)
    await db_session.flush()

    now = utcnow()
    due = FollowUpReminder(
        user_id=user.id,
        application_id=app.id,
        title="Due now",
        remind_at=now - timedelta(minutes=5),
    )
    completed = FollowUpReminder(
        user_id=user.id,
        application_id=app.id,
        title="Already done",
        remind_at=now - timedelta(hours=1),
        completed_at=now,
    )
    future = FollowUpReminder(
        user_id=user.id,
        application_id=app.id,
        title="Next week",
        remind_at=now + timedelta(days=7),
    )
    db_session.add_all([due, completed, future])
    await db_session.commit()

    results = await find_due_reminders(db_session)
    assert [r.title for r in results] == ["Due now"]

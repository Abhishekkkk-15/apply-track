import pytest
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.applications.models import Application
from app.modules.jobs.models import Job
from app.modules.users.models import User
from app.shared.enums import ApplicationStatus, JobSource


async def test_unique_application_per_user_job(db_session: AsyncSession) -> None:
    user = User(email="alice@example.com", name="Alice")
    db_session.add(user)
    await db_session.flush()

    job = Job(user_id=user.id, title="Backend Engineer", source_type=JobSource.MANUAL)
    db_session.add(job)
    await db_session.flush()

    first = Application(
        user_id=user.id,
        job_id=job.id,
        status=ApplicationStatus.APPLIED,
        source=JobSource.MANUAL,
    )
    db_session.add(first)
    await db_session.commit()

    duplicate = Application(
        user_id=user.id,
        job_id=job.id,
        status=ApplicationStatus.SAVED,
        source=JobSource.MANUAL,
    )
    db_session.add(duplicate)
    with pytest.raises(IntegrityError):
        await db_session.commit()
    await db_session.rollback()

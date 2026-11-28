from uuid import uuid4

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.models_base import utcnow
from app.modules.integrations.models import SyncOutbox
from app.modules.users.models import User
from app.workers.outbox_tasks import MAX_OUTBOX_ATTEMPTS, dispatch_outbox_batch


async def test_outbox_dispatch_and_retry_backoff(db_session: AsyncSession) -> None:
    user = User(email="outbox@example.com", name="Outbox")
    db_session.add(user)
    await db_session.flush()

    ok_event = SyncOutbox(
        user_id=user.id,
        event_type="application.upserted",
        aggregate_type="application",
        aggregate_id=uuid4(),
        payload={"application_id": str(uuid4())},
        status="pending",
        attempts=0,
        available_at=utcnow(),
    )
    fail_event = SyncOutbox(
        user_id=user.id,
        event_type="application.fail",
        aggregate_type="application",
        aggregate_id=uuid4(),
        payload={},
        status="pending",
        attempts=MAX_OUTBOX_ATTEMPTS - 1,
        available_at=utcnow(),
    )
    retry_event = SyncOutbox(
        user_id=user.id,
        event_type="application.retry",
        aggregate_type="application",
        aggregate_id=uuid4(),
        payload={},
        status="pending",
        attempts=0,
        available_at=utcnow(),
    )
    db_session.add_all([ok_event, fail_event, retry_event])
    await db_session.commit()

    async def _ok_handler(_db: AsyncSession, _row: SyncOutbox) -> None:
        return None

    async def _fail_handler(_db: AsyncSession, _row: SyncOutbox) -> None:
        raise RuntimeError("Sheets API unavailable")

    stats = await dispatch_outbox_batch(
        db_session,
        handlers={
            "application.upserted": _ok_handler,
            "application.fail": _fail_handler,
            "application.retry": _fail_handler,
        },
    )

    assert stats == {"processed": 1, "retried": 1, "failed": 1}
    await db_session.refresh(ok_event)
    await db_session.refresh(fail_event)
    await db_session.refresh(retry_event)
    assert ok_event.status == "processed"
    assert fail_event.status == "failed"
    assert retry_event.status == "pending"
    assert retry_event.attempts == 1
    assert retry_event.available_at > ok_event.created_at

from collections.abc import AsyncGenerator
from datetime import UTC, datetime, timedelta

import pytest
from fastapi import status
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import create_access_token
from app.main import create_app
from app.modules.integrations.models import SyncOutbox
from app.modules.users.models import User


@pytest.fixture
async def api_client(
    db_session: AsyncSession,
) -> AsyncGenerator[tuple[AsyncClient, dict[str, str], dict[str, str]], None]:
    user_a = User(email="alice@example.com", name="Alice")
    user_b = User(email="bob@example.com", name="Bob")
    db_session.add_all([user_a, user_b])
    await db_session.commit()
    await db_session.refresh(user_a)
    await db_session.refresh(user_b)

    app = create_app()

    async def _override_db() -> AsyncGenerator[AsyncSession, None]:
        yield db_session

    app.dependency_overrides[get_db] = _override_db

    headers_a = {"Authorization": f"Bearer {create_access_token(user_a.id)}"}
    headers_b = {"Authorization": f"Bearer {create_access_token(user_b.id)}"}

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as ac:
        yield ac, headers_a, headers_b


async def test_application_lifecycle_events_outbox_and_isolation(
    api_client: tuple[AsyncClient, dict[str, str], dict[str, str]],
    db_session: AsyncSession,
) -> None:
    client, headers_a, headers_b = api_client

    job_resp = await client.post(
        "/api/v1/jobs",
        json={"title": "Senior Python Engineer", "company": {"name": "TechCorp"}},
        headers=headers_a,
    )
    job_id = job_resp.json()["id"]

    # User B cannot create an application for User A's job
    idor_resp = await client.post(
        "/api/v1/applications",
        json={"job_id": job_id, "status": "applied"},
        headers=headers_b,
    )
    assert idor_resp.status_code == status.HTTP_404_NOT_FOUND

    # User A creates application
    app_resp = await client.post(
        "/api/v1/applications",
        json={"job_id": job_id, "status": "applied", "notes": "Applied directly"},
        headers=headers_a,
    )
    assert app_resp.status_code == status.HTTP_201_CREATED
    app_id = app_resp.json()["id"]

    # Duplicate application for same user+job returns 409
    dup_resp = await client.post(
        "/api/v1/applications",
        json={"job_id": job_id, "status": "saved"},
        headers=headers_a,
    )
    assert dup_resp.status_code == status.HTTP_409_CONFLICT

    # Status update appends event and writes outbox
    patch_resp = await client.patch(
        f"/api/v1/applications/{app_id}",
        json={
            "status": "interview",
            "recruiter_name": "Jane Doe",
            "recruiter_email": "jane@techcorp.com",
            "notes": "Technical screen scheduled",
        },
        headers=headers_a,
    )
    assert patch_resp.status_code == status.HTTP_200_OK
    assert patch_resp.json()["status"] == "interview"
    assert patch_resp.json()["recruiter_name"] == "Jane Doe"
    assert patch_resp.json()["recruiter_email"] == "jane@techcorp.com"

    events_resp = await client.get(f"/api/v1/applications/{app_id}/events", headers=headers_a)
    assert events_resp.status_code == status.HTTP_200_OK
    events = events_resp.json()
    assert len(events) == 2
    assert events[0]["event_type"] == "application_submitted"
    assert events[1]["event_type"] == "status_changed"

    # Reminder creation & completion
    remind_at = (datetime.now(UTC) + timedelta(days=3)).isoformat()
    rem_resp = await client.post(
        f"/api/v1/applications/{app_id}/reminders",
        json={"title": "Follow up with recruiter", "remind_at": remind_at},
        headers=headers_a,
    )
    assert rem_resp.status_code == status.HTTP_201_CREATED

    # User B cannot view User A's application or events
    assert (
        await client.get(f"/api/v1/applications/{app_id}", headers=headers_b)
    ).status_code == 404
    assert (
        await client.get(f"/api/v1/applications/{app_id}/events", headers=headers_b)
    ).status_code == 404

    outbox_rows = (await db_session.execute(select(SyncOutbox))).scalars().all()
    assert len(outbox_rows) == 2

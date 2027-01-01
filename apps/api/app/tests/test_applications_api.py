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


async def test_application_status_history_ordering_deduplication_and_isolation(
    db_session: AsyncSession,
) -> None:
    app = create_app()

    async def _override_db() -> AsyncGenerator[AsyncSession, None]:
        yield db_session

    app.dependency_overrides[get_db] = _override_db

    user_a = User(google_sub="sub-hist-a", email="hist-a@example.com", name="Hist A")
    user_b = User(google_sub="sub-hist-b", email="hist-b@example.com", name="Hist B")
    db_session.add_all([user_a, user_b])
    await db_session.commit()

    headers_a = {"Authorization": f"Bearer {create_access_token(user_a.id)}"}
    headers_b = {"Authorization": f"Bearer {create_access_token(user_b.id)}"}

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        job_resp = await client.post(
            "/api/v1/jobs",
            json={
                "title": "Platform Engineer",
                "company": {"name": "BetaCorp"},
                "job_url": "https://betacorp.example/jobs/42",
            },
            headers=headers_a,
        )
        assert job_resp.status_code == 201
        app_resp = await client.post(
            "/api/v1/applications",
            json={"job_id": job_resp.json()["id"], "status": "saved"},
            headers=headers_a,
        )
        assert app_resp.status_code == 201
        app_id = app_resp.json()["id"]

        # Initially no transitions
        h0 = await client.get(f"/api/v1/applications/{app_id}/status-history", headers=headers_a)
        assert h0.status_code == 200
        assert h0.json() == []

        # Transition via capture_job (saved -> applied)
        cap_applied = await client.post(
            "/api/v1/jobs/capture",
            json={
                "idempotency_key": "hist-cap-2",
                "source": "browser_extension",
                "action": "applied",
                "page_url": "https://betacorp.example/jobs/42",
                "job": {"title": "Platform Engineer", "company_name": "BetaCorp"},
            },
            headers=headers_a,
        )
        assert cap_applied.status_code == 200

        # Repeated update to same status (applied -> applied) must not create duplicate
        same_patch = await client.patch(
            f"/api/v1/applications/{app_id}",
            json={"status": "applied"},
            headers=headers_a,
        )
        assert same_patch.status_code == 200

        # Transition applied -> interview -> offer
        p1 = await client.patch(
            f"/api/v1/applications/{app_id}",
            json={"status": "interview"},
            headers=headers_a,
        )
        assert p1.status_code == 200
        p2 = await client.patch(
            f"/api/v1/applications/{app_id}",
            json={"status": "offer"},
            headers=headers_a,
        )
        assert p2.status_code == 200

        # History returned newest first
        h1 = await client.get(f"/api/v1/applications/{app_id}/status-history", headers=headers_a)
        assert h1.status_code == 200
        items = h1.json()
        assert len(items) == 3
        assert [(i["from_status"], i["to_status"]) for i in items] == [
            ("interview", "offer"),
            ("applied", "interview"),
            ("saved", "applied"),
        ]
        assert all("changed_at" in i and i["changed_at"] for i in items)

        # Multi-user isolation: user_b cannot access user_a's status history
        h_other = await client.get(
            f"/api/v1/applications/{app_id}/status-history", headers=headers_b
        )
        assert h_other.status_code == 404

        # Failed/invalid status update must not alter status or history
        bad_patch = await client.patch(
            f"/api/v1/applications/{app_id}",
            json={"status": "not_a_real_status"},
            headers=headers_a,
        )
        assert bad_patch.status_code == 422
        h_after_bad = await client.get(
            f"/api/v1/applications/{app_id}/status-history", headers=headers_a
        )
        assert h_after_bad.status_code == 200
        assert len(h_after_bad.json()) == 3

from collections.abc import AsyncGenerator

import pytest
from fastapi import status
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import create_access_token
from app.main import create_app
from app.modules.jobs.models import Job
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


async def test_capture_job_idempotency_and_deduplication(
    api_client: tuple[AsyncClient, dict[str, str], dict[str, str]],
    db_session: AsyncSession,
) -> None:
    client, headers_a, headers_b = api_client
    payload = {
        "idempotency_key": "cap-key-001",
        "source": "browser_extension",
        "action": "applied",
        "page_url": "https://jobs.example.com/123?utm_source=linkedin",
        "job": {
            "title": "Backend Engineer",
            "company_name": "Example Technologies",
            "company_website": "https://example.com",
            "location": "Remote",
        },
    }

    first = await client.post("/api/v1/jobs/capture", json=payload, headers=headers_a)
    assert first.status_code == status.HTTP_200_OK
    first_data = first.json()
    assert first_data["created"] is True
    assert first_data["application_id"] is not None

    # Repeat with same idempotency_key
    second = await client.post("/api/v1/jobs/capture", json=payload, headers=headers_a)
    assert second.status_code == status.HTTP_200_OK
    second_data = second.json()
    assert second_data["job_id"] == first_data["job_id"]
    assert second_data["application_id"] == first_data["application_id"]
    assert second_data["deduplicated"] is True

    jobs = (await db_session.execute(select(Job))).scalars().all()
    assert len(jobs) == 1

    # User B cannot access User A's captured job
    get_b = await client.get(f"/api/v1/jobs/{first_data['job_id']}", headers=headers_b)
    assert get_b.status_code == status.HTTP_404_NOT_FOUND


async def test_soft_delete_job_when_referenced_by_application(
    api_client: tuple[AsyncClient, dict[str, str], dict[str, str]],
) -> None:
    client, headers_a, _ = api_client
    job_resp = await client.post(
        "/api/v1/jobs",
        json={"title": "Platform Engineer", "company": {"name": "Cloud Co"}},
        headers=headers_a,
    )
    job_id = job_resp.json()["id"]

    app_resp = await client.post(
        "/api/v1/applications",
        json={"job_id": job_id, "status": "applied"},
        headers=headers_a,
    )
    assert app_resp.status_code == status.HTTP_201_CREATED

    del_resp = await client.delete(f"/api/v1/jobs/{job_id}", headers=headers_a)
    assert del_resp.status_code == status.HTTP_204_NO_CONTENT

    # Job hidden from /jobs list, but application remains intact
    list_jobs = await client.get("/api/v1/jobs", headers=headers_a)
    assert list_jobs.json()["total"] == 0

    app_id = app_resp.json()["id"]
    app_detail = await client.get(f"/api/v1/applications/{app_id}", headers=headers_a)
    assert app_detail.status_code == status.HTTP_200_OK


async def test_list_jobs_unapplied_only_excludes_applied_jobs(
    api_client: tuple[AsyncClient, dict[str, str], dict[str, str]],
) -> None:
    client, headers_a, _ = api_client
    saved_id = (
        await client.post("/api/v1/jobs", json={"title": "Saved Role"}, headers=headers_a)
    ).json()["id"]
    applied_id = (
        await client.post("/api/v1/jobs", json={"title": "Applied Role"}, headers=headers_a)
    ).json()["id"]

    await client.post(
        "/api/v1/applications",
        json={"job_id": applied_id, "status": "applied"},
        headers=headers_a,
    )

    unapplied = (
        await client.get("/api/v1/jobs", params={"unapplied_only": True}, headers=headers_a)
    ).json()
    assert unapplied["total"] == 1
    assert unapplied["items"][0]["id"] == saved_id

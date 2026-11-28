from collections.abc import AsyncGenerator

import pytest
from fastapi import status
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import create_access_token
from app.main import create_app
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


async def test_application_trends_and_source_performance(
    api_client: tuple[AsyncClient, dict[str, str], dict[str, str]],
) -> None:
    client, headers_a, headers_b = api_client
    j1 = (await client.post("/api/v1/jobs", json={"title": "R1"}, headers=headers_a)).json()["id"]
    j2 = (await client.post("/api/v1/jobs", json={"title": "R2"}, headers=headers_a)).json()["id"]

    await client.post(
        "/api/v1/applications",
        json={"job_id": j1, "status": "interview", "source": "browser_extension"},
        headers=headers_a,
    )
    await client.post(
        "/api/v1/applications",
        json={"job_id": j2, "status": "applied", "source": "manual"},
        headers=headers_a,
    )

    trends = await client.get(
        "/api/v1/analytics/application-trends",
        params={"granularity": "month"},
        headers=headers_a,
    )
    assert trends.status_code == status.HTTP_200_OK
    assert trends.json()[0]["count"] == 2

    sources = await client.get("/api/v1/analytics/source-performance", headers=headers_a)
    assert sources.status_code == status.HTTP_200_OK
    by_src = {item["source"]: item for item in sources.json()}
    assert by_src["browser_extension"]["interviews"] == 1
    assert by_src["browser_extension"]["response_rate"] == 1.0
    assert by_src["manual"]["response_rate"] == 0.0

    # User B sees empty analytics
    assert (
        await client.get("/api/v1/analytics/source-performance", headers=headers_b)
    ).json() == []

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


async def test_companies_crud_and_user_isolation(
    api_client: tuple[AsyncClient, dict[str, str], dict[str, str]],
) -> None:
    client, headers_a, headers_b = api_client

    create_resp = await client.post(
        "/api/v1/companies",
        json={"name": "Acme Inc.", "website": "https://www.acme.com"},
        headers=headers_a,
    )
    assert create_resp.status_code == status.HTTP_201_CREATED
    company = create_resp.json()
    assert company["normalized_name"] == "acme"
    assert company["domain"] == "acme.com"

    list_a = await client.get("/api/v1/companies", headers=headers_a)
    assert list_a.json()["total"] == 1

    list_b = await client.get("/api/v1/companies", headers=headers_b)
    assert list_b.json()["total"] == 0

    get_b = await client.get(f"/api/v1/companies/{company['id']}", headers=headers_b)
    assert get_b.status_code == status.HTTP_404_NOT_FOUND

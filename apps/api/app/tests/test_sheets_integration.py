from collections.abc import AsyncGenerator

import pytest
from fastapi import status
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import create_access_token, create_oauth_state_token
from app.main import create_app
from app.modules.integrations.google_sheets.client import OAuthTokens
from app.modules.integrations.google_sheets.mapper import SHEET_HEADERS
from app.modules.integrations.google_sheets.router import get_sheets_client
from app.modules.integrations.google_sheets.service import sync_application_row
from app.modules.integrations.models import Integration
from app.modules.users.models import User


class _FakeSheetsClient:
    def __init__(self) -> None:
        self.rows: list[list[str]] = []

    async def exchange_code(self, code: str) -> OAuthTokens:
        return OAuthTokens(
            access_token=f"access-{code}",
            refresh_token=f"refresh-{code}",
            expires_in=3600,
        )

    async def read_values(
        self, access_token: str, spreadsheet_id: str, range_name: str
    ) -> list[list[str]]:
        return list(self.rows)

    async def update_row(
        self, access_token: str, spreadsheet_id: str, range_name: str, values: list[str]
    ) -> None:
        # Parse 1-based row index from "Applications!A2:K2"
        row_num = int(range_name.split("!")[1].split(":")[0][1:])
        self.rows[row_num - 1] = values

    async def append_row(
        self, access_token: str, spreadsheet_id: str, range_name: str, values: list[str]
    ) -> None:
        self.rows.append(values)


@pytest.fixture
async def sheets_env(
    db_session: AsyncSession,
) -> AsyncGenerator[tuple[AsyncClient, _FakeSheetsClient, User, dict[str, str]], None]:
    user = User(email="sheets@example.com", name="Sheets User")
    db_session.add(user)
    await db_session.commit()
    await db_session.refresh(user)

    fake_client = _FakeSheetsClient()
    app = create_app()

    async def _override_db() -> AsyncGenerator[AsyncSession, None]:
        yield db_session

    app.dependency_overrides[get_db] = _override_db
    app.dependency_overrides[get_sheets_client] = lambda: fake_client

    headers = {"Authorization": f"Bearer {create_access_token(user.id)}"}
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as ac:
        yield ac, fake_client, user, headers


async def test_sheets_connect_configure_sync_reconcile_and_disconnect(
    sheets_env: tuple[AsyncClient, _FakeSheetsClient, User, dict[str, str]],
    db_session: AsyncSession,
) -> None:
    client, fake_client, user, headers = sheets_env

    # Connect & callback
    connect_resp = await client.post("/api/v1/integrations/sheets/connect", headers=headers)
    assert connect_resp.status_code == status.HTTP_200_OK
    assert "spreadsheets" in connect_resp.json()["authorization_url"]

    state = create_oauth_state_token(str(user.id))
    cb_resp = await client.get(
        "/api/v1/integrations/sheets/callback",
        params={"code": "authcode", "state": state},
        follow_redirects=False,
    )
    assert cb_resp.status_code == status.HTTP_302_FOUND

    cfg_resp = await client.post(
        "/api/v1/integrations/sheets/configure",
        json={"spreadsheet_id": "sheet-123", "worksheet_name": "Applications", "auto_sync": True},
        headers=headers,
    )
    assert cfg_resp.status_code == status.HTTP_200_OK

    # Create job + application
    job_id = (
        await client.post(
            "/api/v1/jobs",
            json={"title": "Backend Engineer", "company": {"name": "Acme"}},
            headers=headers,
        )
    ).json()["id"]
    app_id = (
        await client.post(
            "/api/v1/applications",
            json={"job_id": job_id, "status": "applied"},
            headers=headers,
        )
    ).json()["id"]

    # Manual sync returns 202 Accepted
    sync_resp = await client.post("/api/v1/integrations/sheets/sync", headers=headers)
    assert sync_resp.status_code == status.HTTP_202_ACCEPTED

    # Sync row into empty sheet -> writes headers + 1 row
    from uuid import UUID

    synced = await sync_application_row(
        db_session, fake_client, user_id=user.id, application_id=UUID(app_id)
    )
    assert synced is True
    assert len(fake_client.rows) == 2
    assert fake_client.rows[0] == SHEET_HEADERS
    assert fake_client.rows[1][0] == app_id
    assert fake_client.rows[1][5] == "applied"

    # Simulate external row reordering (insert another row before app_id) and update status
    fake_client.rows.insert(1, ["other-uuid", "OtherCo", "OtherRole"])
    await client.patch(
        f"/api/v1/applications/{app_id}",
        json={"status": "interview"},
        headers=headers,
    )

    # Re-sync must update row 3 (by Application ID), NOT overwrite row 2!
    await sync_application_row(
        db_session, fake_client, user_id=user.id, application_id=UUID(app_id)
    )
    assert len(fake_client.rows) == 3
    assert fake_client.rows[1][0] == "other-uuid"
    assert fake_client.rows[2][0] == app_id
    assert fake_client.rows[2][5] == "interview"

    # Disconnect wipes encrypted tokens
    disc_resp = await client.post("/api/v1/integrations/sheets/disconnect", headers=headers)
    assert disc_resp.status_code == status.HTTP_204_NO_CONTENT
    integration = (
        await db_session.execute(select(Integration).where(Integration.user_id == user.id))
    ).scalar_one()
    assert integration.status == "disconnected"
    assert integration.access_token_encrypted is None
    assert integration.refresh_token_encrypted is None


async def test_ensure_fresh_access_token_refreshes_expired_token(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    from datetime import timedelta

    from app.core.encryption import decrypt_token, encrypt_token
    from app.core.models_base import utcnow
    from app.modules.integrations import oauth_refresh

    async def _fake_refresh(_refresh_token: str) -> tuple[str, int]:
        return "new-fresh-access-token", 3600

    monkeypatch.setattr(oauth_refresh, "refresh_google_access_token", _fake_refresh)

    integ = Integration(
        user_id=None,  # type: ignore[arg-type]
        provider="google_sheets",
        status="connected",
        access_token_encrypted=encrypt_token("old-expired-token"),
        refresh_token_encrypted=encrypt_token("valid-refresh-token"),
        token_expires_at=utcnow() - timedelta(minutes=5),
    )

    token = await oauth_refresh.ensure_fresh_access_token(integ)
    assert token == "new-fresh-access-token"
    assert decrypt_token(integ.access_token_encrypted) == "new-fresh-access-token"

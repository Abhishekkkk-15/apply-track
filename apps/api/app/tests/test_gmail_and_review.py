from collections.abc import AsyncGenerator
from typing import Any

import pytest
from fastapi import status
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import create_access_token, create_oauth_state_token
from app.main import create_app
from app.modules.integrations.gmail.client import GmailOAuthTokens
from app.modules.integrations.gmail.router import get_gmail_client
from app.modules.integrations.models import EmailRecord, Integration
from app.modules.users.models import User


class _FakeGmailClient:
    def __init__(self) -> None:
        self.messages: dict[str, dict[str, Any]] = {}
        self.history_id = "1001"

    async def exchange_code(self, code: str) -> GmailOAuthTokens:
        return GmailOAuthTokens(
            access_token=f"gmail-access-{code}",
            refresh_token=f"gmail-refresh-{code}",
            expires_in=3600,
        )

    async def list_history(
        self, access_token: str, start_history_id: str
    ) -> tuple[list[str], str | None]:
        return list(self.messages.keys()), self.history_id

    async def list_recent_message_ids(
        self, access_token: str, max_results: int = 25
    ) -> tuple[list[str], str | None]:
        return list(self.messages.keys()), self.history_id

    async def get_message(self, access_token: str, message_id: str) -> dict[str, Any]:
        return self.messages[message_id]

    async def watch_mailbox(self, access_token: str, topic_name: str) -> dict[str, Any]:
        return {"historyId": self.history_id}


@pytest.fixture
async def gmail_env(
    db_session: AsyncSession,
) -> AsyncGenerator[
    tuple[AsyncClient, _FakeGmailClient, User, dict[str, str], dict[str, str]], None
]:
    user_a = User(email="alice@example.com", name="Alice")
    user_b = User(email="bob@example.com", name="Bob")
    db_session.add_all([user_a, user_b])
    await db_session.commit()
    await db_session.refresh(user_a)
    await db_session.refresh(user_b)

    fake_client = _FakeGmailClient()
    app = create_app()

    async def _override_db() -> AsyncGenerator[AsyncSession, None]:
        yield db_session

    app.dependency_overrides[get_db] = _override_db
    app.dependency_overrides[get_gmail_client] = lambda: fake_client

    headers_a = {"Authorization": f"Bearer {create_access_token(user_a.id)}"}
    headers_b = {"Authorization": f"Bearer {create_access_token(user_b.id)}"}
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as ac:
        yield ac, fake_client, user_a, headers_a, headers_b


async def test_gmail_sync_high_confidence_and_ambiguous_review_and_isolation(
    gmail_env: tuple[AsyncClient, _FakeGmailClient, User, dict[str, str], dict[str, str]],
    db_session: AsyncSession,
) -> None:
    client, fake_client, user_a, headers_a, headers_b = gmail_env

    # Connect Gmail
    conn = await client.post("/api/v1/integrations/gmail/connect", headers=headers_a)
    assert conn.status_code == status.HTTP_200_OK
    assert "gmail.readonly" in conn.json()["authorization_url"]

    state = create_oauth_state_token(str(user_a.id))
    cb = await client.get(
        "/api/v1/integrations/gmail/callback",
        params={"code": "code-a", "state": state},
        follow_redirects=False,
    )
    assert cb.status_code == status.HTTP_302_FOUND

    # Create two jobs at Acme Corp (same domain) -> two applications
    j1 = (
        await client.post(
            "/api/v1/jobs",
            json={
                "title": "Backend Engineer",
                "company": {"name": "Acme Corp", "website": "https://acme.com"},
            },
            headers=headers_a,
        )
    ).json()["id"]
    j2 = (
        await client.post(
            "/api/v1/jobs",
            json={
                "title": "Frontend Engineer",
                "company": {"name": "Acme Corp", "website": "https://acme.com"},
            },
            headers=headers_a,
        )
    ).json()["id"]

    app1 = (
        await client.post(
            "/api/v1/applications", json={"job_id": j1, "status": "applied"}, headers=headers_a
        )
    ).json()["id"]
    app2 = (
        await client.post(
            "/api/v1/applications", json={"job_id": j2, "status": "applied"}, headers=headers_a
        )
    ).json()["id"]

    # Message 1: high-confidence match (domain + title) -> auto-updates app1 to interview
    # Message 2: ambiguous (Acme domain only, no role title) -> goes to needs_review
    fake_client.messages = {
        "msg-1": {
            "id": "msg-1",
            "threadId": "thr-1",
            "snippet": "We would like to schedule an interview for the Backend Engineer role.",
            "payload": {
                "headers": [
                    {"name": "From", "value": "Talent <jobs@acme.com>"},
                    {"name": "Subject", "value": "Interview Invitation: Backend Engineer"},
                ]
            },
        },
        "msg-2": {
            "id": "msg-2",
            "threadId": "thr-2",
            "snippet": "Please complete this coding assessment for Acme Corp.",
            "payload": {
                "headers": [
                    {"name": "From", "value": "Recruiting <noreply@acme.com>"},
                    {"name": "Subject", "value": "Next steps with Acme Corp"},
                ]
            },
        },
    }

    sync_resp = await client.post("/api/v1/integrations/gmail/sync", headers=headers_a)
    assert sync_resp.status_code == status.HTTP_202_ACCEPTED
    assert sync_resp.json()["stats"] == {
        "processed": 2,
        "matched": 1,
        "needs_review": 1,
        "duplicates": 0,
    }

    # Re-sync same messages -> deduplicated
    sync_again = await client.post("/api/v1/integrations/gmail/sync", headers=headers_a)
    assert sync_again.json()["stats"]["duplicates"] == 2

    # app1 auto-updated to interview + recruiter extracted; app2 untouched
    app1_detail = (await client.get(f"/api/v1/applications/{app1}", headers=headers_a)).json()
    app2_detail = (await client.get(f"/api/v1/applications/{app2}", headers=headers_a)).json()
    assert app1_detail["status"] == "interview"
    assert app1_detail["recruiter_name"] == "Talent"
    assert app1_detail["recruiter_email"] == "jobs@acme.com"
    assert app2_detail["status"] == "applied"
    assert app2_detail["recruiter_email"] is None

    # Review queue shows msg-2 for User A, empty for User B
    review_a = (await client.get("/api/v1/emails/review", headers=headers_a)).json()
    assert len(review_a) == 1
    email_id = review_a[0]["id"]
    assert (await client.get("/api/v1/emails/review", headers=headers_b)).json() == []

    # User B cannot match User A's email
    assert (
        await client.post(
            f"/api/v1/emails/{email_id}/match",
            json={"application_id": app2, "confirm": True},
            headers=headers_b,
        )
    ).status_code == status.HTTP_404_NOT_FOUND

    # User A confirms match to app2 -> updates app2 to assessment
    match_resp = await client.post(
        f"/api/v1/emails/{email_id}/match",
        json={"application_id": app2, "confirm": True},
        headers=headers_a,
    )
    assert match_resp.status_code == status.HTTP_200_OK
    assert match_resp.json()["review_status"] == "processed"

    app2_after = (await client.get(f"/api/v1/applications/{app2}", headers=headers_a)).json()
    assert app2_after["status"] == "assessment"

    # Disconnect wipes encrypted tokens
    await client.post("/api/v1/integrations/gmail/disconnect", headers=headers_a)
    integ = (
        await db_session.execute(
            select(Integration).where(
                Integration.user_id == user_a.id, Integration.provider == "gmail"
            )
        )
    ).scalar_one()
    assert integ.status == "disconnected"
    assert integ.access_token_encrypted is None

    records = (await db_session.execute(select(EmailRecord))).scalars().all()
    assert len(records) == 2

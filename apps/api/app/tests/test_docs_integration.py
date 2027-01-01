import uuid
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
from app.modules.events.models import ApplicationEvent
from app.modules.integrations.google_docs.client import DocsOAuthTokens
from app.modules.integrations.google_docs.router import get_docs_client
from app.modules.integrations.google_docs.service import parse_google_doc_id
from app.modules.integrations.models import Integration
from app.modules.users.models import User


class _FakeDocsClient:
    def __init__(self) -> None:
        self.copied: list[tuple[str, str]] = []
        self.batch_updates: list[tuple[str, list[dict[str, Any]]]] = []

    async def exchange_code(self, code: str) -> DocsOAuthTokens:
        return DocsOAuthTokens(
            access_token=f"docs-access-{code}",
            refresh_token=f"docs-refresh-{code}",
            expires_in=3600,
        )

    async def get_document(self, access_token: str, document_id: str) -> dict[str, Any]:
        return {
            "documentId": document_id,
            "title": "Master Software Resume",
            "body": {
                "content": [
                    {
                        "paragraph": {
                            "elements": [
                                {
                                    "textRun": {
                                        "content": "Alex Mercer - Senior Engineer\n",
                                        "textStyle": {"bold": True},
                                    }
                                }
                            ]
                        }
                    },
                    {
                        "table": {
                            "tableRows": [
                                {
                                    "tableCells": [
                                        {
                                            "content": [
                                                {
                                                    "paragraph": {
                                                        "elements": [
                                                            {
                                                                "textRun": {
                                                                    "content": "Built Python APIs\n"
                                                                }
                                                            }
                                                        ]
                                                    }
                                                }
                                            ]
                                        }
                                    ]
                                }
                            ]
                        }
                    },
                ]
            },
        }

    async def copy_document(
        self, access_token: str, document_id: str, new_title: str
    ) -> dict[str, Any]:
        new_id = f"cloned-{len(self.copied) + 1}-{document_id}"
        self.copied.append((document_id, new_title))
        return {"id": new_id, "name": new_title}

    async def batch_update_document(
        self, access_token: str, document_id: str, requests: list[dict[str, Any]]
    ) -> dict[str, Any]:
        self.batch_updates.append((document_id, requests))
        return {"documentId": document_id, "replies": []}


def test_parse_google_doc_id_handles_urls_and_rejects_invalid() -> None:
    assert (
        parse_google_doc_id("https://docs.google.com/document/d/1AbCdEfGhIjKlMnOp/edit?usp=sharing")
        == "1AbCdEfGhIjKlMnOp"
    )
    assert parse_google_doc_id("1AbCdEfGhIjKlMnOp") == "1AbCdEfGhIjKlMnOp"

    with pytest.raises(Exception) as exc_info:
        parse_google_doc_id("https://evil.example.com/../../etc/passwd")
    assert getattr(exc_info.value, "code", None) == "INVALID_DOCUMENT_ID"


@pytest.fixture
async def docs_env(
    db_session: AsyncSession,
) -> AsyncGenerator[tuple[AsyncClient, _FakeDocsClient, User, dict[str, str]], None]:
    user = User(email="docs@example.com", name="Docs User")
    db_session.add(user)
    await db_session.commit()
    await db_session.refresh(user)

    fake_client = _FakeDocsClient()
    app = create_app()

    async def _override_db() -> AsyncGenerator[AsyncSession, None]:
        yield db_session

    app.dependency_overrides[get_db] = _override_db
    app.dependency_overrides[get_docs_client] = lambda: fake_client

    headers = {"Authorization": f"Bearer {create_access_token(user.id)}"}
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as ac:
        yield ac, fake_client, user, headers


async def test_docs_connect_configure_read_tailor_and_disconnect(
    docs_env: tuple[AsyncClient, _FakeDocsClient, User, dict[str, str]],
    db_session: AsyncSession,
) -> None:
    client, fake_client, user, headers = docs_env

    # Connect & OAuth callback
    connect_resp = await client.post("/api/v1/integrations/docs/connect", headers=headers)
    assert connect_resp.status_code == status.HTTP_200_OK
    assert "documents" in connect_resp.json()["authorization_url"]

    state = create_oauth_state_token(str(user.id))
    cb_resp = await client.get(
        "/api/v1/integrations/docs/callback",
        params={"code": "authcode", "state": state},
        follow_redirects=False,
    )
    assert cb_resp.status_code == status.HTTP_302_FOUND

    # Configure base Google Doc via full URL
    cfg_resp = await client.post(
        "/api/v1/integrations/docs/configure",
        json={"document_url_or_id": "https://docs.google.com/document/d/1MasterDocId123/edit"},
        headers=headers,
    )
    assert cfg_resp.status_code == status.HTTP_200_OK
    assert cfg_resp.json()["template_document_id"] == "1MasterDocId123"
    assert cfg_resp.json()["template_title"] == "Master Software Resume"

    # Read template paragraphs (body + table cell) and styled runs
    tpl_resp = await client.get("/api/v1/integrations/docs/template", headers=headers)
    assert tpl_resp.status_code == status.HTTP_200_OK
    assert "Alex Mercer - Senior Engineer" in tpl_resp.json()["paragraphs"]
    assert "Built Python APIs" in tpl_resp.json()["paragraphs"]
    assert any(
        r["text"] == "Alex Mercer - Senior Engineer" and r["bold"] is True
        for r in tpl_resp.json()["runs"]
    )

    # Create job + application
    job_id = (
        await client.post(
            "/api/v1/jobs",
            json={"title": "Staff Backend Engineer", "company": {"name": "Acme"}},
            headers=headers,
        )
    ).json()["id"]
    app_id = (
        await client.post(
            "/api/v1/applications",
            json={"job_id": job_id, "status": "saved"},
            headers=headers,
        )
    ).json()["id"]

    # Clone & apply AI edits
    tailor_resp = await client.post(
        "/api/v1/integrations/docs/tailor",
        json={
            "title": "Resume - Acme - Staff Backend Engineer",
            "application_id": app_id,
            "replacements": [
                {"find": "Built Python APIs", "replace": "Built FastAPI & PostgreSQL microservices"}
            ],
        },
        headers=headers,
    )
    assert tailor_resp.status_code == status.HTTP_200_OK
    body = tailor_resp.json()
    assert body["document_id"] == "cloned-1-1MasterDocId123"
    assert body["document_url"] == "https://docs.google.com/document/d/cloned-1-1MasterDocId123/edit"
    assert body["replacements_applied"] == 1
    assert len(fake_client.copied) == 1
    assert len(fake_client.batch_updates) == 1

    # Timeline event recorded
    events = (
        await db_session.execute(
            select(ApplicationEvent).where(ApplicationEvent.application_id == uuid.UUID(app_id))
        )
    ).scalars().all()
    assert any(ev.description == body["document_url"] for ev in events)

    # Disconnect wipes tokens
    disc_resp = await client.post("/api/v1/integrations/docs/disconnect", headers=headers)
    assert disc_resp.status_code == status.HTTP_204_NO_CONTENT
    integ = (
        await db_session.execute(
            select(Integration).where(
                Integration.user_id == user.id, Integration.provider == "google_docs"
            )
        )
    ).scalar_one()
    assert integ.status == "disconnected"
    assert integ.access_token_encrypted is None


async def test_docs_tailor_rejects_other_users_application(
    docs_env: tuple[AsyncClient, _FakeDocsClient, User, dict[str, str]],
    db_session: AsyncSession,
) -> None:
    client, fake_client, user_a, headers_a = docs_env

    # Connect user_a
    state_a = create_oauth_state_token(str(user_a.id))
    await client.get(
        "/api/v1/integrations/docs/callback",
        params={"code": "a", "state": state_a},
        follow_redirects=False,
    )
    await client.post(
        "/api/v1/integrations/docs/configure",
        json={"document_url_or_id": "1MasterDocId123"},
        headers=headers_a,
    )

    # Create user_b and user_b's application
    user_b = User(email="other@example.com", name="Other User")
    db_session.add(user_b)
    await db_session.commit()
    await db_session.refresh(user_b)
    headers_b = {"Authorization": f"Bearer {create_access_token(user_b.id)}"}

    job_b = (
        await client.post("/api/v1/jobs", json={"title": "Secret Role"}, headers=headers_b)
    ).json()["id"]
    app_b = (
        await client.post(
            "/api/v1/applications", json={"job_id": job_b, "status": "saved"}, headers=headers_b
        )
    ).json()["id"]

    # User A tries to attach tailored doc to User B's application
    resp = await client.post(
        "/api/v1/integrations/docs/tailor",
        json={"title": "Leaked", "application_id": app_b, "replacements": []},
        headers=headers_a,
    )
    assert resp.status_code == status.HTTP_404_NOT_FOUND
    assert len(fake_client.copied) == 0

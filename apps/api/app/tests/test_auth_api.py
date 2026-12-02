from collections.abc import AsyncGenerator

import pytest
from fastapi import status
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import create_oauth_state_token
from app.main import create_app
from app.modules.auth.router import get_google_oauth_client
from app.modules.auth.schemas import GoogleUserInfo


class _FakeGoogleOAuthClient:
    async def fetch_user_info(self, code: str) -> GoogleUserInfo:
        return GoogleUserInfo(
            sub=f"google-sub-{code}",
            email=f"{code}@example.com",
            name=f"User {code}",
            picture="https://example.com/avatar.png",
        )


@pytest.fixture
async def client(db_session: AsyncSession) -> AsyncGenerator[AsyncClient, None]:
    app = create_app()

    async def _override_db() -> AsyncGenerator[AsyncSession, None]:
        yield db_session

    app.dependency_overrides[get_db] = _override_db
    app.dependency_overrides[get_google_oauth_client] = lambda: _FakeGoogleOAuthClient()

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as ac:
        yield ac


async def test_google_login_redirects_with_state(client: AsyncClient) -> None:
    resp = await client.get("/api/v1/auth/google/login", follow_redirects=False)
    assert resp.status_code == status.HTTP_302_FOUND
    location = resp.headers["location"]
    assert "accounts.google.com/o/oauth2/v2/auth" in location
    assert "state=" in location
    assert "scope=openid+email+profile" in location


async def test_callback_rejects_invalid_state(client: AsyncClient) -> None:
    resp = await client.get(
        "/api/v1/auth/google/callback",
        params={"code": "alice", "state": "invalid-state"},
        follow_redirects=False,
    )
    assert resp.status_code == status.HTTP_401_UNAUTHORIZED
    assert resp.json()["error"]["code"] == "INVALID_TOKEN"


async def test_oauth_callback_sets_cookies_and_me_and_refresh_and_logout(
    client: AsyncClient,
) -> None:
    state = create_oauth_state_token("nonce-1")
    cb_resp = await client.get(
        "/api/v1/auth/google/callback",
        params={"code": "alice", "state": state},
        follow_redirects=False,
    )
    assert cb_resp.status_code == status.HTTP_302_FOUND
    assert "applytrack_access" in client.cookies
    assert "applytrack_refresh" in client.cookies

    me_resp = await client.get("/api/v1/auth/me")
    assert me_resp.status_code == status.HTTP_200_OK
    assert me_resp.json()["email"] == "alice@example.com"
    assert me_resp.json()["name"] == "User alice"

    refresh_resp = await client.post("/api/v1/auth/refresh")
    assert refresh_resp.status_code == status.HTTP_200_OK
    assert "access_token" in refresh_resp.json()

    logout_resp = await client.post("/api/v1/auth/logout")
    assert logout_resp.status_code == status.HTTP_204_NO_CONTENT

    me_after = await client.get("/api/v1/auth/me")
    assert me_after.status_code == status.HTTP_401_UNAUTHORIZED


async def test_me_unauthenticated_returns_401(client: AsyncClient) -> None:
    resp = await client.get("/api/v1/auth/me")
    assert resp.status_code == status.HTTP_401_UNAUTHORIZED
    assert resp.json()["error"]["code"] == "UNAUTHENTICATED"


async def test_two_users_isolated_by_bearer_token(client: AsyncClient) -> None:
    state_a = create_oauth_state_token("nonce-a")
    await client.get(
        "/api/v1/auth/google/callback",
        params={"code": "alice", "state": state_a},
        follow_redirects=False,
    )
    alice_resp = await client.post("/api/v1/auth/refresh")
    alice_token = alice_resp.json()["access_token"]

    client.cookies.clear()
    state_b = create_oauth_state_token("nonce-b")
    await client.get(
        "/api/v1/auth/google/callback",
        params={"code": "bob", "state": state_b},
        follow_redirects=False,
    )
    bob_resp = await client.post("/api/v1/auth/refresh")
    bob_token = bob_resp.json()["access_token"]

    me_a = await client.get(
        "/api/v1/auth/me", headers={"Authorization": f"Bearer {alice_token}"}
    )
    me_b = await client.get(
        "/api/v1/auth/me", headers={"Authorization": f"Bearer {bob_token}"}
    )
    assert me_a.status_code == status.HTTP_200_OK
    assert me_b.status_code == status.HTTP_200_OK
    assert me_a.json()["email"] == "alice@example.com"
    assert me_b.json()["email"] == "bob@example.com"
    assert me_a.json()["id"] != me_b.json()["id"]


async def test_extension_token_issue_and_bearer_auth(client: AsyncClient) -> None:
    unauth = await client.post("/api/v1/auth/extension-token")
    assert unauth.status_code == status.HTTP_401_UNAUTHORIZED

    state = create_oauth_state_token("nonce-ext")
    await client.get(
        "/api/v1/auth/google/callback",
        params={"code": "extuser", "state": state},
        follow_redirects=False,
    )
    tok_resp = await client.post("/api/v1/auth/extension-token")
    assert tok_resp.status_code == status.HTTP_200_OK
    ext_token = tok_resp.json()["access_token"]
    assert tok_resp.json()["expires_in_days"] == 30

    client.cookies.clear()
    me_bearer = await client.get(
        "/api/v1/auth/me", headers={"Authorization": f"Bearer {ext_token}"}
    )
    assert me_bearer.status_code == status.HTTP_200_OK
    assert me_bearer.json()["email"] == "extuser@example.com"

    # Extension token must not be accepted via cookie
    me_cookie = await client.get(
        "/api/v1/auth/me", cookies={"applytrack_access": ext_token}
    )
    assert me_cookie.status_code == status.HTTP_401_UNAUTHORIZED


async def test_chrome_extension_cors_preflight(client: AsyncClient) -> None:
    origin = "chrome-extension://abcdefghijklmnop"
    resp = await client.options(
        "/api/v1/jobs/capture",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "authorization,content-type",
        },
    )
    assert resp.status_code == status.HTTP_200_OK
    assert resp.headers.get("access-control-allow-origin") == origin

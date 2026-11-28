import secrets
from typing import Protocol
from urllib.parse import urlencode
from uuid import UUID

import httpx
from fastapi import status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.security import (
    create_access_token,
    create_oauth_state_token,
    create_refresh_token,
    decode_token,
)
from app.modules.auth.schemas import GoogleUserInfo
from app.modules.users.models import User
from app.shared.exceptions import AppError

GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo"
LOGIN_SCOPES = "openid email profile"


class GoogleOAuthClient(Protocol):
    async def fetch_user_info(self, code: str) -> GoogleUserInfo: ...


class HttpxGoogleOAuthClient:
    """Google OAuth2 client for sign-in only (kept separate from Gmail/Sheets scopes)."""

    async def fetch_user_info(self, code: str) -> GoogleUserInfo:
        settings = get_settings()
        if not settings.google_client_id or not settings.google_client_secret:
            raise AppError(
                code="OAUTH_NOT_CONFIGURED",
                message="Google OAuth credentials are not configured",
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        async with httpx.AsyncClient(timeout=10.0) as client:
            token_resp = await client.post(
                GOOGLE_TOKEN_URL,
                data={
                    "code": code,
                    "client_id": settings.google_client_id,
                    "client_secret": settings.google_client_secret,
                    "redirect_uri": settings.google_redirect_uri,
                    "grant_type": "authorization_code",
                },
            )
            if token_resp.status_code != 200:
                raise AppError(
                    code="OAUTH_EXCHANGE_FAILED",
                    message="Failed to exchange Google authorization code",
                    status_code=status.HTTP_401_UNAUTHORIZED,
                )
            access_token = token_resp.json().get("access_token")
            if not access_token:
                raise AppError(
                    code="OAUTH_EXCHANGE_FAILED",
                    message="Google token response missing access token",
                    status_code=status.HTTP_401_UNAUTHORIZED,
                )

            userinfo_resp = await client.get(
                GOOGLE_USERINFO_URL,
                headers={"Authorization": f"Bearer {access_token}"},
            )
            if userinfo_resp.status_code != 200:
                raise AppError(
                    code="OAUTH_USERINFO_FAILED",
                    message="Failed to fetch Google user profile",
                    status_code=status.HTTP_401_UNAUTHORIZED,
                )
            return GoogleUserInfo(**userinfo_resp.json())


def build_google_login_url() -> str:
    """Generate Google OAuth authorization URL with signed state token."""
    settings = get_settings()
    state = create_oauth_state_token(secrets.token_urlsafe(16))
    params = urlencode(
        {
            "client_id": settings.google_client_id,
            "redirect_uri": settings.google_redirect_uri,
            "response_type": "code",
            "scope": LOGIN_SCOPES,
            "state": state,
            "access_type": "online",
            "prompt": "select_account",
        }
    )
    return f"{GOOGLE_AUTH_URL}?{params}"


async def authenticate_google_user(
    db: AsyncSession,
    oauth_client: GoogleOAuthClient,
    code: str,
    state: str,
) -> tuple[User, str, str]:
    """Validate OAuth state, exchange code, upsert user, and issue session tokens."""
    decode_token(state, expected_type="oauth_state")
    info = await oauth_client.fetch_user_info(code)

    result = await db.execute(
        select(User).where((User.google_sub == info.sub) | (User.email == info.email))
    )
    user = result.scalar_one_or_none()
    if user is None:
        user = User(
            email=info.email,
            name=info.name,
            avatar_url=info.picture,
            google_sub=info.sub,
            is_active=True,
        )
        db.add(user)
    else:
        user.google_sub = info.sub
        user.name = info.name
        user.avatar_url = info.picture

    await db.commit()
    await db.refresh(user)

    access_token = create_access_token(user.id)
    refresh_token = create_refresh_token(user.id)
    return user, access_token, refresh_token


async def refresh_user_session(db: AsyncSession, refresh_token: str | None) -> tuple[str, str]:
    """Validate refresh token and rotate access/refresh tokens."""
    if not refresh_token:
        raise AppError(
            code="UNAUTHENTICATED",
            message="Missing refresh token",
            status_code=status.HTTP_401_UNAUTHORIZED,
        )

    payload = decode_token(refresh_token, expected_type="refresh")
    try:
        user_id = UUID(payload.sub)
    except ValueError as exc:
        raise AppError(
            code="INVALID_TOKEN",
            message="Invalid refresh token subject",
            status_code=status.HTTP_401_UNAUTHORIZED,
        ) from exc

    result = await db.execute(select(User).where(User.id == user_id, User.is_active.is_(True)))
    user = result.scalar_one_or_none()
    if user is None:
        raise AppError(
            code="UNAUTHENTICATED",
            message="User not found or inactive",
            status_code=status.HTTP_401_UNAUTHORIZED,
        )

    return create_access_token(user.id), create_refresh_token(user.id)

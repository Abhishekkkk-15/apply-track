from datetime import UTC, timedelta

import httpx
from fastapi import status

from app.core.config import get_settings
from app.core.encryption import decrypt_token, encrypt_token
from app.core.models_base import utcnow
from app.modules.integrations.models import Integration
from app.shared.enums import IntegrationStatus
from app.shared.exceptions import AppError

GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"


async def refresh_google_access_token(refresh_token: str) -> tuple[str, int]:
    """Exchange a Google OAuth refresh_token for a new access_token and expires_in."""
    settings = get_settings()
    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.post(
            GOOGLE_TOKEN_URL,
            data={
                "client_id": settings.google_client_id,
                "client_secret": settings.google_client_secret,
                "refresh_token": refresh_token,
                "grant_type": "refresh_token",
            },
        )
        if resp.status_code != 200:
            raise AppError(
                code="OAUTH_REFRESH_FAILED",
                message="Google OAuth refresh token is invalid or revoked",
                status_code=status.HTTP_401_UNAUTHORIZED,
            )
        data = resp.json()
        return data["access_token"], int(data.get("expires_in", 3600))


async def ensure_fresh_access_token(integration: Integration) -> str:
    """Return a valid plaintext access token, refreshing it if expired or near expiry."""
    if not integration.access_token_encrypted:
        raise AppError(
            code="INTEGRATION_NOT_CONNECTED",
            message="Integration has no access token",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    now = utcnow()
    expires_at = integration.token_expires_at
    if expires_at is not None and expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=UTC)

    needs_refresh = expires_at is not None and expires_at <= (now + timedelta(seconds=60))
    if not needs_refresh:
        return decrypt_token(integration.access_token_encrypted)

    if not integration.refresh_token_encrypted:
        return decrypt_token(integration.access_token_encrypted)

    refresh_plain = decrypt_token(integration.refresh_token_encrypted)
    try:
        new_access, expires_in = await refresh_google_access_token(refresh_plain)
    except AppError:
        integration.status = str(IntegrationStatus.REAUTH_REQUIRED)
        integration.last_error = "OAuth authorization expired or revoked; please reconnect"
        raise

    integration.access_token_encrypted = encrypt_token(new_access)
    integration.token_expires_at = now + timedelta(seconds=expires_in)
    integration.last_error = None
    return new_access

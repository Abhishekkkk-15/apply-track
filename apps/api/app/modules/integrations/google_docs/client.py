from typing import Any, Protocol

import httpx
from fastapi import status
from pydantic import BaseModel

from app.core.config import get_settings
from app.shared.exceptions import AppError

GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
DOCS_API_BASE = "https://docs.googleapis.com/v1/documents"
DRIVE_API_BASE = "https://www.googleapis.com/drive/v3/files"


class DocsOAuthTokens(BaseModel):
    access_token: str
    refresh_token: str | None = None
    expires_in: int = 3600


class GoogleDocsClient(Protocol):
    async def exchange_code(self, code: str) -> DocsOAuthTokens: ...
    async def get_document(self, access_token: str, document_id: str) -> dict[str, Any]: ...
    async def copy_document(
        self, access_token: str, document_id: str, new_title: str
    ) -> dict[str, Any]: ...
    async def batch_update_document(
        self, access_token: str, document_id: str, requests: list[dict[str, Any]]
    ) -> dict[str, Any]: ...


class HttpxGoogleDocsClient:
    """Google Docs v1 + Google Drive v3 client using httpx."""

    async def exchange_code(self, code: str) -> DocsOAuthTokens:
        settings = get_settings()
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(
                GOOGLE_TOKEN_URL,
                data={
                    "code": code,
                    "client_id": settings.google_client_id,
                    "client_secret": settings.google_client_secret,
                    "redirect_uri": settings.google_docs_redirect_uri,
                    "grant_type": "authorization_code",
                },
            )
            if resp.status_code != 200:
                raise AppError(
                    code="DOCS_OAUTH_FAILED",
                    message="Failed to exchange Google Docs authorization code",
                    status_code=status.HTTP_401_UNAUTHORIZED,
                )
            return DocsOAuthTokens(**resp.json())

    async def get_document(self, access_token: str, document_id: str) -> dict[str, Any]:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(
                f"{DOCS_API_BASE}/{document_id}",
                headers={"Authorization": f"Bearer {access_token}"},
            )
            resp.raise_for_status()
            return resp.json()

    async def copy_document(
        self, access_token: str, document_id: str, new_title: str
    ) -> dict[str, Any]:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(
                f"{DRIVE_API_BASE}/{document_id}/copy",
                headers={"Authorization": f"Bearer {access_token}"},
                json={"name": new_title},
            )
            resp.raise_for_status()
            return resp.json()

    async def batch_update_document(
        self, access_token: str, document_id: str, requests: list[dict[str, Any]]
    ) -> dict[str, Any]:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(
                f"{DOCS_API_BASE}/{document_id}:batchUpdate",
                headers={"Authorization": f"Bearer {access_token}"},
                json={"requests": requests},
            )
            resp.raise_for_status()
            return resp.json()

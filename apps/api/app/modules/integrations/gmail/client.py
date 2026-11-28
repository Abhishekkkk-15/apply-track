from typing import Any, Protocol

import httpx
from fastapi import status
from pydantic import BaseModel

from app.core.config import get_settings
from app.shared.exceptions import AppError

GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GMAIL_API_BASE = "https://gmail.googleapis.com/gmail/v1/users/me"


class GmailOAuthTokens(BaseModel):
    access_token: str
    refresh_token: str | None = None
    expires_in: int = 3600


class GmailClient(Protocol):
    async def exchange_code(self, code: str) -> GmailOAuthTokens: ...
    async def list_history(
        self, access_token: str, start_history_id: str
    ) -> tuple[list[str], str | None]: ...
    async def list_recent_message_ids(
        self, access_token: str, max_results: int = 25
    ) -> tuple[list[str], str | None]: ...
    async def get_message(self, access_token: str, message_id: str) -> dict[str, Any]: ...
    async def watch_mailbox(self, access_token: str, topic_name: str) -> dict[str, Any]: ...


class HttpxGmailClient:
    """Gmail API v1 client using httpx."""

    async def exchange_code(self, code: str) -> GmailOAuthTokens:
        settings = get_settings()
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(
                GOOGLE_TOKEN_URL,
                data={
                    "code": code,
                    "client_id": settings.google_client_id,
                    "client_secret": settings.google_client_secret,
                    "redirect_uri": settings.google_gmail_redirect_uri,
                    "grant_type": "authorization_code",
                },
            )
            if resp.status_code != 200:
                raise AppError(
                    code="GMAIL_OAUTH_FAILED",
                    message="Failed to exchange Gmail authorization code",
                    status_code=status.HTTP_401_UNAUTHORIZED,
                )
            return GmailOAuthTokens(**resp.json())

    async def list_history(
        self, access_token: str, start_history_id: str
    ) -> tuple[list[str], str | None]:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(
                f"{GMAIL_API_BASE}/history",
                params={"startHistoryId": start_history_id, "historyTypes": "messageAdded"},
                headers={"Authorization": f"Bearer {access_token}"},
            )
            resp.raise_for_status()
            data = resp.json()
            msg_ids: list[str] = []
            for item in data.get("history", []):
                for added in item.get("messagesAdded", []):
                    mid = added.get("message", {}).get("id")
                    if mid:
                        msg_ids.append(mid)
            return msg_ids, data.get("historyId")

    async def list_recent_message_ids(
        self, access_token: str, max_results: int = 25
    ) -> tuple[list[str], str | None]:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(
                f"{GMAIL_API_BASE}/messages",
                params={"maxResults": max_results},
                headers={"Authorization": f"Bearer {access_token}"},
            )
            resp.raise_for_status()
            data = resp.json()
            msg_ids = [m["id"] for m in data.get("messages", []) if "id" in m]
            return msg_ids, None

    async def get_message(self, access_token: str, message_id: str) -> dict[str, Any]:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(
                f"{GMAIL_API_BASE}/messages/{message_id}",
                params={"format": "metadata", "metadataHeaders": ["From", "Subject", "Date"]},
                headers={"Authorization": f"Bearer {access_token}"},
            )
            resp.raise_for_status()
            return resp.json()

    async def watch_mailbox(self, access_token: str, topic_name: str) -> dict[str, Any]:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(
                f"{GMAIL_API_BASE}/watch",
                headers={"Authorization": f"Bearer {access_token}"},
                json={"topicName": topic_name, "labelIds": ["INBOX"]},
            )
            resp.raise_for_status()
            return resp.json()

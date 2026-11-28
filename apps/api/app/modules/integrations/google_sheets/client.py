from typing import Protocol

import httpx
from fastapi import status
from pydantic import BaseModel

from app.core.config import get_settings
from app.shared.exceptions import AppError

GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
SHEETS_API_BASE = "https://sheets.googleapis.com/v4/spreadsheets"


class OAuthTokens(BaseModel):
    access_token: str
    refresh_token: str | None = None
    expires_in: int = 3600


class GoogleSheetsClient(Protocol):
    async def exchange_code(self, code: str) -> OAuthTokens: ...
    async def read_values(
        self, access_token: str, spreadsheet_id: str, range_name: str
    ) -> list[list[str]]: ...
    async def update_row(
        self, access_token: str, spreadsheet_id: str, range_name: str, values: list[str]
    ) -> None: ...
    async def append_row(
        self, access_token: str, spreadsheet_id: str, range_name: str, values: list[str]
    ) -> None: ...


class HttpxGoogleSheetsClient:
    """Google Sheets API v4 client using httpx."""

    async def exchange_code(self, code: str) -> OAuthTokens:
        settings = get_settings()
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(
                GOOGLE_TOKEN_URL,
                data={
                    "code": code,
                    "client_id": settings.google_client_id,
                    "client_secret": settings.google_client_secret,
                    "redirect_uri": settings.google_sheets_redirect_uri,
                    "grant_type": "authorization_code",
                },
            )
            if resp.status_code != 200:
                raise AppError(
                    code="SHEETS_OAUTH_FAILED",
                    message="Failed to exchange Google Sheets authorization code",
                    status_code=status.HTTP_401_UNAUTHORIZED,
                )
            return OAuthTokens(**resp.json())

    async def read_values(
        self, access_token: str, spreadsheet_id: str, range_name: str
    ) -> list[list[str]]:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(
                f"{SHEETS_API_BASE}/{spreadsheet_id}/values/{range_name}",
                headers={"Authorization": f"Bearer {access_token}"},
            )
            resp.raise_for_status()
            return resp.json().get("values", [])

    async def update_row(
        self, access_token: str, spreadsheet_id: str, range_name: str, values: list[str]
    ) -> None:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.put(
                f"{SHEETS_API_BASE}/{spreadsheet_id}/values/{range_name}",
                params={"valueInputOption": "USER_ENTERED"},
                headers={"Authorization": f"Bearer {access_token}"},
                json={"values": [values]},
            )
            resp.raise_for_status()

    async def append_row(
        self, access_token: str, spreadsheet_id: str, range_name: str, values: list[str]
    ) -> None:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(
                f"{SHEETS_API_BASE}/{spreadsheet_id}/values/{range_name}:append",
                params={"valueInputOption": "USER_ENTERED"},
                headers={"Authorization": f"Bearer {access_token}"},
                json={"values": [values]},
            )
            resp.raise_for_status()

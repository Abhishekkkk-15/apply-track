from datetime import timedelta
from urllib.parse import urlencode
from uuid import UUID

from fastapi import status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.encryption import encrypt_token
from app.core.models_base import utcnow
from app.core.security import create_oauth_state_token, decode_token
from app.modules.applications.models import Application
from app.modules.companies.models import Company
from app.modules.integrations.google_sheets.client import GoogleSheetsClient
from app.modules.integrations.google_sheets.mapper import (
    SHEET_HEADERS,
    map_application_to_row,
    reconcile_row_index,
)
from app.modules.integrations.google_sheets.schemas import SheetsConfigureRequest
from app.modules.integrations.models import Integration, SheetSyncState
from app.modules.integrations.oauth_refresh import ensure_fresh_access_token
from app.modules.integrations.outbox_service import enqueue_outbox_event
from app.modules.jobs.models import Job
from app.shared.enums import IntegrationProvider, IntegrationStatus
from app.shared.exceptions import AppError

GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
SHEETS_SCOPES = "https://www.googleapis.com/auth/spreadsheets"


def build_sheets_connect_url(user_id: UUID) -> str:
    """Build Google Sheets OAuth URL (separate scope from login)."""
    settings = get_settings()
    state = create_oauth_state_token(str(user_id))
    params = urlencode(
        {
            "client_id": settings.google_client_id,
            "redirect_uri": settings.google_sheets_redirect_uri,
            "response_type": "code",
            "scope": SHEETS_SCOPES,
            "state": state,
            "access_type": "offline",
            "prompt": "consent",
        }
    )
    return f"{GOOGLE_AUTH_URL}?{params}"


async def handle_sheets_callback(
    db: AsyncSession,
    sheets_client: GoogleSheetsClient,
    code: str,
    state: str,
) -> Integration:
    """Validate state, exchange code, and store encrypted Sheets tokens."""
    payload = decode_token(state, expected_type="oauth_state")
    user_id = UUID(payload.sub)
    tokens = await sheets_client.exchange_code(code)

    existing = (
        await db.execute(
            select(Integration).where(
                Integration.user_id == user_id,
                Integration.provider == str(IntegrationProvider.GOOGLE_SHEETS),
            )
        )
    ).scalar_one_or_none()

    expires_at = utcnow() + timedelta(seconds=tokens.expires_in)
    if existing is None:
        integration = Integration(
            user_id=user_id,
            provider=str(IntegrationProvider.GOOGLE_SHEETS),
            status=str(IntegrationStatus.CONNECTED),
            access_token_encrypted=encrypt_token(tokens.access_token),
            refresh_token_encrypted=(
                encrypt_token(tokens.refresh_token) if tokens.refresh_token else None
            ),
            token_expires_at=expires_at,
            scopes=[SHEETS_SCOPES],
            settings={"auto_sync": True},
        )
        db.add(integration)
        await db.flush()
    else:
        integration = existing
        integration.status = str(IntegrationStatus.CONNECTED)
        integration.access_token_encrypted = encrypt_token(tokens.access_token)
        if tokens.refresh_token:
            integration.refresh_token_encrypted = encrypt_token(tokens.refresh_token)
        integration.token_expires_at = expires_at
        integration.last_error = None

    await db.commit()
    await db.refresh(integration)
    return integration


async def configure_sheets(
    db: AsyncSession, user_id: UUID, data: SheetsConfigureRequest
) -> SheetSyncState:
    integration = (
        await db.execute(
            select(Integration).where(
                Integration.user_id == user_id,
                Integration.provider == str(IntegrationProvider.GOOGLE_SHEETS),
            )
        )
    ).scalar_one_or_none()
    if integration is None or integration.status == IntegrationStatus.DISCONNECTED:
        raise AppError(
            code="INTEGRATION_NOT_CONNECTED",
            message="Google Sheets integration is not connected",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    integration.settings = {**integration.settings, "auto_sync": data.auto_sync}
    state = (
        await db.execute(
            select(SheetSyncState).where(SheetSyncState.integration_id == integration.id)
        )
    ).scalar_one_or_none()
    if state is None:
        state = SheetSyncState(
            integration_id=integration.id,
            spreadsheet_id=data.spreadsheet_id,
            worksheet_name=data.worksheet_name,
        )
        db.add(state)
    else:
        state.spreadsheet_id = data.spreadsheet_id
        state.worksheet_name = data.worksheet_name

    await db.commit()
    await db.refresh(state)
    return state


async def trigger_manual_sheets_sync(db: AsyncSession, user_id: UUID) -> int:
    """Enqueue outbox sync events for all of the user's applications."""
    integration = (
        await db.execute(
            select(Integration).where(
                Integration.user_id == user_id,
                Integration.provider == str(IntegrationProvider.GOOGLE_SHEETS),
                Integration.status == str(IntegrationStatus.CONNECTED),
            )
        )
    ).scalar_one_or_none()
    if integration is None:
        raise AppError(
            code="INTEGRATION_NOT_CONNECTED",
            message="Google Sheets integration is not connected",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    app_ids = list(
        (await db.execute(select(Application.id).where(Application.user_id == user_id)))
        .scalars()
        .all()
    )
    for app_id in app_ids:
        enqueue_outbox_event(
            db,
            user_id=user_id,
            event_type="application.upserted",
            aggregate_type="application",
            aggregate_id=app_id,
            payload={"application_id": str(app_id)},
        )
    await db.commit()
    return len(app_ids)


async def disconnect_sheets(db: AsyncSession, user_id: UUID) -> None:
    integration = (
        await db.execute(
            select(Integration).where(
                Integration.user_id == user_id,
                Integration.provider == str(IntegrationProvider.GOOGLE_SHEETS),
            )
        )
    ).scalar_one_or_none()
    if integration is not None:
        integration.status = str(IntegrationStatus.DISCONNECTED)
        integration.access_token_encrypted = None
        integration.refresh_token_encrypted = None
        integration.token_expires_at = None
        integration.last_error = None
        await db.commit()


async def sync_application_row(
    db: AsyncSession,
    sheets_client: GoogleSheetsClient,
    *,
    user_id: UUID,
    application_id: UUID,
) -> bool:
    """Upsert a single application row into the user's configured Google Sheet by Application ID."""
    integration = (
        await db.execute(
            select(Integration).where(
                Integration.user_id == user_id,
                Integration.provider == str(IntegrationProvider.GOOGLE_SHEETS),
                Integration.status == str(IntegrationStatus.CONNECTED),
            )
        )
    ).scalar_one_or_none()
    if integration is None or not integration.access_token_encrypted:
        return False

    state = (
        await db.execute(
            select(SheetSyncState).where(SheetSyncState.integration_id == integration.id)
        )
    ).scalar_one_or_none()
    if state is None or not state.spreadsheet_id or not state.worksheet_name:
        return False

    row_tuple = (
        await db.execute(
            select(Application, Job, Company)
            .join(Job, Application.job_id == Job.id)
            .outerjoin(Company, Job.company_id == Company.id)
            .where(Application.id == application_id, Application.user_id == user_id)
        )
    ).one_or_none()
    if row_tuple is None:
        return False

    app, job, company = row_tuple
    access_token = await ensure_fresh_access_token(integration)
    worksheet = state.worksheet_name

    existing_rows = await sheets_client.read_values(
        access_token, state.spreadsheet_id, f"{worksheet}!A:L"
    )
    if not existing_rows:
        await sheets_client.append_row(
            access_token, state.spreadsheet_id, f"{worksheet}!A:L", SHEET_HEADERS
        )
        existing_rows = [SHEET_HEADERS]

    row_values = map_application_to_row(app, job, company)
    match_idx = reconcile_row_index(existing_rows, str(app.id))
    if match_idx is not None:
        await sheets_client.update_row(
            access_token,
            state.spreadsheet_id,
            f"{worksheet}!A{match_idx}:L{match_idx}",
            row_values,
        )
    else:
        await sheets_client.append_row(
            access_token, state.spreadsheet_id, f"{worksheet}!A:L", row_values
        )

    now = utcnow()
    integration.last_synced_at = now
    integration.last_error = None
    state.last_synced_at = now
    state.last_error = None
    await db.commit()
    return True

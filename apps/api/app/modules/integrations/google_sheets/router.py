from fastapi import APIRouter, Depends, Query, status
from fastapi.responses import RedirectResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.integrations.google_sheets.client import (
    GoogleSheetsClient,
    HttpxGoogleSheetsClient,
)
from app.modules.integrations.google_sheets.schemas import (
    SheetsConfigureRequest,
    SheetsConnectResponse,
    SyncAcceptedResponse,
)
from app.modules.integrations.google_sheets.service import (
    build_sheets_connect_url,
    configure_sheets,
    disconnect_sheets,
    handle_sheets_callback,
    trigger_manual_sheets_sync,
)
from app.modules.users.models import User

router = APIRouter(prefix="/integrations/sheets", tags=["integrations"])


def get_sheets_client() -> GoogleSheetsClient:
    return HttpxGoogleSheetsClient()


@router.post("/connect", response_model=SheetsConnectResponse)
async def connect_sheets(
    current_user: User = Depends(get_current_user),
) -> SheetsConnectResponse:
    return SheetsConnectResponse(authorization_url=build_sheets_connect_url(current_user.id))


@router.get("/callback")
async def sheets_callback(
    code: str = Query(...),
    state: str = Query(...),
    db: AsyncSession = Depends(get_db),
    sheets_client: GoogleSheetsClient = Depends(get_sheets_client),
) -> RedirectResponse:
    settings = get_settings()
    await handle_sheets_callback(db, sheets_client, code=code, state=state)
    return RedirectResponse(
        url=f"{settings.frontend_url}/integrations", status_code=status.HTTP_302_FOUND
    )


@router.post("/configure")
async def post_configure_sheets(
    payload: SheetsConfigureRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict[str, str | None]:
    state = await configure_sheets(db, current_user.id, payload)
    return {
        "spreadsheet_id": state.spreadsheet_id,
        "worksheet_name": state.worksheet_name,
    }


@router.post("/sync", response_model=SyncAcceptedResponse, status_code=status.HTTP_202_ACCEPTED)
async def post_sync_sheets(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> SyncAcceptedResponse:
    count = await trigger_manual_sheets_sync(db, current_user.id)
    return SyncAcceptedResponse(
        status="accepted",
        message=f"Enqueued {count} application(s) for Google Sheets synchronization",
    )


@router.post("/disconnect", status_code=status.HTTP_204_NO_CONTENT)
async def post_disconnect_sheets(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    await disconnect_sheets(db, current_user.id)

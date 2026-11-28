from fastapi import APIRouter, Depends, Query, status
from fastapi.responses import RedirectResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.integrations.gmail.client import GmailClient, HttpxGmailClient
from app.modules.integrations.gmail.schemas import GmailConnectResponse, PubSubPushPayload
from app.modules.integrations.gmail.service import (
    build_gmail_connect_url,
    disconnect_gmail,
    handle_gmail_callback,
    sync_gmail_for_user,
)
from app.modules.users.models import User

router = APIRouter(prefix="/integrations/gmail", tags=["integrations"])


def get_gmail_client() -> GmailClient:
    return HttpxGmailClient()


@router.post("/connect", response_model=GmailConnectResponse)
async def connect_gmail(
    current_user: User = Depends(get_current_user),
) -> GmailConnectResponse:
    return GmailConnectResponse(authorization_url=build_gmail_connect_url(current_user.id))


@router.get("/callback")
async def gmail_callback(
    code: str = Query(...),
    state: str = Query(...),
    db: AsyncSession = Depends(get_db),
    gmail_client: GmailClient = Depends(get_gmail_client),
) -> RedirectResponse:
    settings = get_settings()
    await handle_gmail_callback(db, gmail_client, code=code, state=state)
    return RedirectResponse(
        url=f"{settings.frontend_url}/integrations", status_code=status.HTTP_302_FOUND
    )


@router.post("/sync", status_code=status.HTTP_202_ACCEPTED)
async def post_sync_gmail(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    gmail_client: GmailClient = Depends(get_gmail_client),
) -> dict[str, object]:
    stats = await sync_gmail_for_user(db, gmail_client, current_user.id)
    return {"status": "accepted", "stats": stats}


@router.post("/disconnect", status_code=status.HTTP_204_NO_CONTENT)
async def post_disconnect_gmail(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    await disconnect_gmail(db, current_user.id)


@router.post("/webhook", status_code=status.HTTP_202_ACCEPTED)
async def gmail_pubsub_webhook(_payload: PubSubPushPayload) -> dict[str, str]:
    """Acknowledge Pub/Sub notification without inline email processing."""
    return {"status": "accepted"}

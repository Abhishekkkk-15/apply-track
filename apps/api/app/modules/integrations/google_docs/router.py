from fastapi import APIRouter, Depends, Query, status
from fastapi.responses import RedirectResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.integrations.google_docs.client import (
    GoogleDocsClient,
    HttpxGoogleDocsClient,
)
from app.modules.integrations.google_docs.schemas import (
    DocsConfigureRequest,
    DocsConfigureResponse,
    DocsConnectResponse,
    DocsTailorRequest,
    DocsTailorResponse,
    DocsTemplateResponse,
)
from app.modules.integrations.google_docs.service import (
    build_docs_connect_url,
    configure_docs,
    disconnect_docs,
    handle_docs_callback,
    read_template_document,
    tailor_google_doc,
)
from app.modules.users.models import User

router = APIRouter(prefix="/integrations/docs", tags=["integrations"])


def get_docs_client() -> GoogleDocsClient:
    return HttpxGoogleDocsClient()


@router.post("/connect", response_model=DocsConnectResponse)
async def connect_docs(
    current_user: User = Depends(get_current_user),
) -> DocsConnectResponse:
    return DocsConnectResponse(authorization_url=build_docs_connect_url(current_user.id))


@router.get("/callback")
async def docs_callback(
    code: str = Query(...),
    state: str = Query(...),
    db: AsyncSession = Depends(get_db),
    docs_client: GoogleDocsClient = Depends(get_docs_client),
) -> RedirectResponse:
    settings = get_settings()
    await handle_docs_callback(db, docs_client, code=code, state=state)
    return RedirectResponse(
        url=f"{settings.frontend_url}/integrations", status_code=status.HTTP_302_FOUND
    )


@router.post("/configure", response_model=DocsConfigureResponse)
async def post_configure_docs(
    payload: DocsConfigureRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    docs_client: GoogleDocsClient = Depends(get_docs_client),
) -> DocsConfigureResponse:
    return await configure_docs(db, docs_client, current_user.id, payload)


@router.get("/template", response_model=DocsTemplateResponse)
async def get_docs_template(
    document_url_or_id: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    docs_client: GoogleDocsClient = Depends(get_docs_client),
) -> DocsTemplateResponse:
    return await read_template_document(
        db, docs_client, current_user.id, document_url_or_id=document_url_or_id
    )


@router.post("/tailor", response_model=DocsTailorResponse)
async def post_tailor_doc(
    payload: DocsTailorRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    docs_client: GoogleDocsClient = Depends(get_docs_client),
) -> DocsTailorResponse:
    return await tailor_google_doc(db, docs_client, current_user.id, payload)


@router.post("/disconnect", status_code=status.HTTP_204_NO_CONTENT)
async def post_disconnect_docs(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    await disconnect_docs(db, current_user.id)

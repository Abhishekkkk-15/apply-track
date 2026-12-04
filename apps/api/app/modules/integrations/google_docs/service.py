import re
from datetime import timedelta
from typing import Any
from urllib.parse import urlencode
from uuid import UUID

import httpx
from fastapi import status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.encryption import encrypt_token
from app.core.models_base import utcnow
from app.core.security import create_oauth_state_token, decode_token
from app.modules.applications.models import Application
from app.modules.events.service import build_application_event
from app.modules.integrations.google_docs.client import GoogleDocsClient
from app.modules.integrations.google_docs.schemas import (
    DocsConfigureRequest,
    DocsConfigureResponse,
    DocsStyledRun,
    DocsTailorRequest,
    DocsTailorResponse,
    DocsTemplateResponse,
)
from app.modules.integrations.models import Integration
from app.modules.integrations.oauth_refresh import ensure_fresh_access_token
from app.shared.enums import (
    ApplicationEventType,
    IntegrationProvider,
    IntegrationStatus,
    JobSource,
)
from app.shared.exceptions import AppError

GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
DOCS_SCOPES = (
    "https://www.googleapis.com/auth/documents "
    "https://www.googleapis.com/auth/drive.readonly "
    "https://www.googleapis.com/auth/drive.file"
)
_DOC_URL_RE = re.compile(r"docs\.google\.com/document/d/([A-Za-z0-9_-]+)")
_DOC_ID_RE = re.compile(r"^[A-Za-z0-9_-]{8,128}$")


def parse_google_doc_id(raw: str) -> str:
    """Extract and validate a Google Docs document ID from a URL or raw ID."""
    cleaned = raw.strip()
    url_match = _DOC_URL_RE.search(cleaned)
    candidate = url_match.group(1) if url_match else cleaned
    if not _DOC_ID_RE.match(candidate):
        raise AppError(
            code="INVALID_DOCUMENT_ID",
            message="Provide a valid Google Docs URL or document ID",
            status_code=status.HTTP_400_BAD_REQUEST,
        )
    return candidate


def _extract_paragraphs_and_runs(
    elements: list[dict[str, Any]],
) -> tuple[list[str], list[DocsStyledRun]]:
    """Recursively extract paragraphs and single-style text runs from Google Docs."""
    paragraphs: list[str] = []
    styled_runs: list[DocsStyledRun] = []
    for item in elements:
        if "paragraph" in item:
            runs = item["paragraph"].get("elements", [])
            parts: list[str] = []
            for r in runs:
                text_run = r.get("textRun")
                if not text_run:
                    continue
                content = str(text_run.get("content", ""))
                parts.append(content)
                clean_run = content.strip("\r\n").strip()
                if len(clean_run) >= 3:
                    style = text_run.get("textStyle", {})
                    styled_runs.append(
                        DocsStyledRun(
                            text=clean_run,
                            bold=bool(style.get("bold", False)),
                            italic=bool(style.get("italic", False)),
                        )
                    )
            line = "".join(parts).strip()
            if line:
                paragraphs.append(line)
        elif "table" in item:
            for row in item["table"].get("tableRows", []):
                for cell in row.get("tableCells", []):
                    sub_p, sub_r = _extract_paragraphs_and_runs(cell.get("content", []))
                    paragraphs.extend(sub_p)
                    styled_runs.extend(sub_r)
    return paragraphs, styled_runs


def build_docs_connect_url(user_id: UUID) -> str:
    """Build Google Docs/Drive OAuth URL with separate integration scopes."""
    settings = get_settings()
    state = create_oauth_state_token(str(user_id))
    params = urlencode(
        {
            "client_id": settings.google_client_id,
            "redirect_uri": settings.google_docs_redirect_uri,
            "response_type": "code",
            "scope": DOCS_SCOPES,
            "state": state,
            "access_type": "offline",
            "prompt": "consent",
        }
    )
    return f"{GOOGLE_AUTH_URL}?{params}"


async def handle_docs_callback(
    db: AsyncSession,
    docs_client: GoogleDocsClient,
    code: str,
    state: str,
) -> Integration:
    """Validate OAuth state, exchange code, and store encrypted Google Docs tokens."""
    payload = decode_token(state, expected_type="oauth_state")
    user_id = UUID(payload.sub)
    tokens = await docs_client.exchange_code(code)

    existing = (
        await db.execute(
            select(Integration).where(
                Integration.user_id == user_id,
                Integration.provider == str(IntegrationProvider.GOOGLE_DOCS),
            )
        )
    ).scalar_one_or_none()

    expires_at = utcnow() + timedelta(seconds=tokens.expires_in)
    scopes = DOCS_SCOPES.split()
    if existing is None:
        integration = Integration(
            user_id=user_id,
            provider=str(IntegrationProvider.GOOGLE_DOCS),
            status=str(IntegrationStatus.CONNECTED),
            access_token_encrypted=encrypt_token(tokens.access_token),
            refresh_token_encrypted=(
                encrypt_token(tokens.refresh_token) if tokens.refresh_token else None
            ),
            token_expires_at=expires_at,
            scopes=scopes,
            settings={},
        )
        db.add(integration)
    else:
        integration = existing
        integration.status = str(IntegrationStatus.CONNECTED)
        integration.access_token_encrypted = encrypt_token(tokens.access_token)
        if tokens.refresh_token:
            integration.refresh_token_encrypted = encrypt_token(tokens.refresh_token)
        integration.token_expires_at = expires_at
        integration.scopes = scopes
        integration.last_error = None

    await db.commit()
    await db.refresh(integration)
    return integration


async def _get_connected_docs_integration(db: AsyncSession, user_id: UUID) -> Integration:
    integration = (
        await db.execute(
            select(Integration).where(
                Integration.user_id == user_id,
                Integration.provider == str(IntegrationProvider.GOOGLE_DOCS),
            )
        )
    ).scalar_one_or_none()

    if integration is None or integration.status != str(IntegrationStatus.CONNECTED):
        raise AppError(
            code="DOCS_NOT_CONNECTED",
            message="Google Docs integration is not connected",
            status_code=status.HTTP_400_BAD_REQUEST,
        )
    return integration


async def _fetch_doc_or_raise(
    db: AsyncSession,
    integration: Integration,
    docs_client: GoogleDocsClient,
    access_token: str,
    document_id: str,
) -> dict[str, Any]:
    try:
        return await docs_client.get_document(access_token, document_id)
    except httpx.HTTPStatusError as exc:
        if exc.response.status_code in (401, 403):
            integration.status = str(IntegrationStatus.REAUTH_REQUIRED)
            integration.last_error = "Google Docs authorization expired or insufficient permissions"
            await db.commit()
            raise AppError(
                code="DOCS_AUTH_ERROR",
                message="Google Docs authorization error; please reconnect",
                status_code=status.HTTP_401_UNAUTHORIZED,
            ) from exc
        if exc.response.status_code == 404:
            raise AppError(
                code="DOCUMENT_NOT_FOUND",
                message="Google Doc not found or not accessible",
                status_code=status.HTTP_404_NOT_FOUND,
            ) from exc
        raise AppError(
            code="DOCS_API_ERROR",
            message="Failed to communicate with Google Docs API",
            status_code=status.HTTP_502_BAD_GATEWAY,
        ) from exc


async def configure_docs(
    db: AsyncSession,
    docs_client: GoogleDocsClient,
    user_id: UUID,
    payload: DocsConfigureRequest,
) -> DocsConfigureResponse:
    """Validate access to the template Google Doc and save it on the user's integration."""
    integration = await _get_connected_docs_integration(db, user_id)
    document_id = parse_google_doc_id(payload.document_url_or_id)
    access_token = await ensure_fresh_access_token(integration)
    doc = await _fetch_doc_or_raise(db, integration, docs_client, access_token, document_id)
    title = str(doc.get("title") or "Untitled Document")

    integration.settings = {
        **(integration.settings or {}),
        "template_document_id": document_id,
        "template_title": title,
    }
    integration.last_error = None
    await db.commit()
    return DocsConfigureResponse(template_document_id=document_id, template_title=title)


async def read_template_document(
    db: AsyncSession,
    docs_client: GoogleDocsClient,
    user_id: UUID,
    document_url_or_id: str | None = None,
) -> DocsTemplateResponse:
    """Fetch paragraphs and text from the configured (or specified) Google Doc."""
    integration = await _get_connected_docs_integration(db, user_id)
    raw_id = document_url_or_id or (integration.settings or {}).get("template_document_id")
    if not raw_id:
        raise AppError(
            code="DOCS_NOT_CONFIGURED",
            message="Configure a base Google Doc template in Integrations first",
            status_code=status.HTTP_400_BAD_REQUEST,
        )
    document_id = parse_google_doc_id(str(raw_id))
    access_token = await ensure_fresh_access_token(integration)
    doc = await _fetch_doc_or_raise(db, integration, docs_client, access_token, document_id)

    body_content = doc.get("body", {}).get("content", [])
    paragraphs, runs = _extract_paragraphs_and_runs(body_content)
    return DocsTemplateResponse(
        document_id=document_id,
        title=str(doc.get("title") or "Untitled Document"),
        paragraphs=paragraphs,
        full_text="\n".join(paragraphs),
        runs=runs,
    )


async def tailor_google_doc(
    db: AsyncSession,
    docs_client: GoogleDocsClient,
    user_id: UUID,
    payload: DocsTailorRequest,
) -> DocsTailorResponse:
    """Clone the base Google Doc, apply replaceAllText edits, and link to application."""
    integration = await _get_connected_docs_integration(db, user_id)

    application: Application | None = None
    if payload.application_id is not None:
        application = (
            await db.execute(
                select(Application).where(
                    Application.id == payload.application_id,
                    Application.user_id == user_id,
                )
            )
        ).scalar_one_or_none()
        if application is None:
            raise AppError(
                code="RESOURCE_NOT_FOUND",
                message="Application not found",
                status_code=status.HTTP_404_NOT_FOUND,
            )

    raw_source = payload.source_document_id or (integration.settings or {}).get(
        "template_document_id"
    )
    if not raw_source:
        raise AppError(
            code="DOCS_NOT_CONFIGURED",
            message="Configure a base Google Doc template in Integrations first",
            status_code=status.HTTP_400_BAD_REQUEST,
        )
    source_id = parse_google_doc_id(str(raw_source))
    access_token = await ensure_fresh_access_token(integration)

    try:
        copied = await docs_client.copy_document(access_token, source_id, payload.title.strip())
    except httpx.HTTPStatusError as exc:
        if exc.response.status_code in (401, 403):
            integration.status = str(IntegrationStatus.REAUTH_REQUIRED)
            integration.last_error = "Google Drive copy permission error; please reconnect"
            await db.commit()
            raise AppError(
                code="DOCS_AUTH_ERROR",
                message="Google Docs/Drive authorization error; please reconnect",
                status_code=status.HTTP_401_UNAUTHORIZED,
            ) from exc
        raise AppError(
            code="DOCS_COPY_FAILED",
            message="Failed to clone Google Doc",
            status_code=status.HTTP_502_BAD_GATEWAY,
        ) from exc

    new_doc_id = str(copied["id"])
    requests: list[dict[str, Any]] = []
    for item in payload.replacements:
        find_text = item.find.replace("\r\n", "\n").strip("\n")
        replace_text = item.replace.replace("\r\n", "\n").strip("\n")
        if find_text.strip() and find_text != replace_text:
            requests.append(
                {
                    "replaceAllText": {
                        "containsText": {"text": find_text, "matchCase": True},
                        "replaceText": replace_text,
                    }
                }
            )

    if requests:
        try:
            await docs_client.batch_update_document(access_token, new_doc_id, requests)
        except httpx.HTTPStatusError as exc:
            raise AppError(
                code="DOCS_UPDATE_FAILED",
                message="Cloned Google Doc, but failed to apply text edits",
                status_code=status.HTTP_502_BAD_GATEWAY,
            ) from exc

    doc_url = f"https://docs.google.com/document/d/{new_doc_id}/edit"
    now = utcnow()
    integration.last_synced_at = now
    integration.last_error = None

    if application is not None:
        application.last_activity_at = now
        db.add(
            build_application_event(
                user_id=user_id,
                application_id=application.id,
                event_type=ApplicationEventType.NOTE_ADDED,
                title=f"Tailored Google Doc: {payload.title.strip()}",
                description=doc_url,
                source=JobSource.MANUAL,
                metadata={"google_doc_id": new_doc_id, "google_doc_url": doc_url},
                occurred_at=now,
            )
        )

    await db.commit()
    return DocsTailorResponse(
        document_id=new_doc_id,
        title=payload.title.strip(),
        document_url=doc_url,
        replacements_applied=len(requests),
    )


async def disconnect_docs(db: AsyncSession, user_id: UUID) -> None:
    """Disconnect Google Docs integration and wipe stored credentials."""
    integration = (
        await db.execute(
            select(Integration).where(
                Integration.user_id == user_id,
                Integration.provider == str(IntegrationProvider.GOOGLE_DOCS),
            )
        )
    ).scalar_one_or_none()
    if integration is None:
        return
    integration.status = str(IntegrationStatus.DISCONNECTED)
    integration.access_token_encrypted = None
    integration.refresh_token_encrypted = None
    integration.token_expires_at = None
    integration.last_error = None
    await db.commit()

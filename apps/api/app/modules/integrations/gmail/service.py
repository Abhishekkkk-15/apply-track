from datetime import timedelta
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
from app.modules.applications.schemas import ApplicationUpdate
from app.modules.applications.service import get_application_detail, update_application
from app.modules.events.schemas import ApplicationEventCreate
from app.modules.events.service import build_application_event
from app.modules.integrations.gmail.classifier import classify_email
from app.modules.integrations.gmail.client import GmailClient
from app.modules.integrations.gmail.parser import parse_gmail_message
from app.modules.integrations.models import EmailRecord, EmailSyncState, Integration
from app.modules.integrations.oauth_refresh import ensure_fresh_access_token
from app.modules.matching.email_matcher import AUTO_MATCH_THRESHOLD, match_email_to_application
from app.shared.enums import (
    ApplicationEventType,
    IntegrationProvider,
    IntegrationStatus,
    JobSource,
)
from app.shared.exceptions import AppError

GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GMAIL_SCOPES = "https://www.googleapis.com/auth/gmail.readonly"


def build_gmail_connect_url(user_id: UUID) -> str:
    """Build Gmail OAuth URL with read-only scope (separate from login)."""
    settings = get_settings()
    state = create_oauth_state_token(str(user_id))
    params = urlencode(
        {
            "client_id": settings.google_client_id,
            "redirect_uri": settings.google_gmail_redirect_uri,
            "response_type": "code",
            "scope": GMAIL_SCOPES,
            "state": state,
            "access_type": "offline",
            "prompt": "consent",
        }
    )
    return f"{GOOGLE_AUTH_URL}?{params}"


async def handle_gmail_callback(
    db: AsyncSession,
    gmail_client: GmailClient,
    code: str,
    state: str,
) -> Integration:
    payload = decode_token(state, expected_type="oauth_state")
    user_id = UUID(payload.sub)
    tokens = await gmail_client.exchange_code(code)

    existing = (
        await db.execute(
            select(Integration).where(
                Integration.user_id == user_id,
                Integration.provider == str(IntegrationProvider.GMAIL),
            )
        )
    ).scalar_one_or_none()

    expires_at = utcnow() + timedelta(seconds=tokens.expires_in)
    if existing is None:
        integration = Integration(
            user_id=user_id,
            provider=str(IntegrationProvider.GMAIL),
            status=str(IntegrationStatus.CONNECTED),
            access_token_encrypted=encrypt_token(tokens.access_token),
            refresh_token_encrypted=(
                encrypt_token(tokens.refresh_token) if tokens.refresh_token else None
            ),
            token_expires_at=expires_at,
            scopes=[GMAIL_SCOPES],
            settings={},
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


async def disconnect_gmail(db: AsyncSession, user_id: UUID) -> None:
    integration = (
        await db.execute(
            select(Integration).where(
                Integration.user_id == user_id,
                Integration.provider == str(IntegrationProvider.GMAIL),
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


async def sync_gmail_for_user(
    db: AsyncSession,
    gmail_client: GmailClient,
    user_id: UUID,
) -> dict[str, int]:
    """Incrementally fetch, deduplicate, classify, and route Gmail messages."""
    integration = (
        await db.execute(
            select(Integration).where(
                Integration.user_id == user_id,
                Integration.provider == str(IntegrationProvider.GMAIL),
                Integration.status == str(IntegrationStatus.CONNECTED),
            )
        )
    ).scalar_one_or_none()
    if integration is None or not integration.access_token_encrypted:
        raise AppError(
            code="INTEGRATION_NOT_CONNECTED",
            message="Gmail integration is not connected",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    sync_state = (
        await db.execute(
            select(EmailSyncState).where(EmailSyncState.integration_id == integration.id)
        )
    ).scalar_one_or_none()
    if sync_state is None:
        sync_state = EmailSyncState(integration_id=integration.id)
        db.add(sync_state)
        await db.flush()

    access_token = await ensure_fresh_access_token(integration)
    try:
        if sync_state.history_id:
            msg_ids, new_history_id = await gmail_client.list_history(
                access_token, sync_state.history_id
            )
        else:
            msg_ids, new_history_id = await gmail_client.list_recent_message_ids(access_token)
    except httpx.HTTPStatusError as exc:
        if exc.response.status_code in (401, 403):
            integration.status = str(IntegrationStatus.REAUTH_REQUIRED)
            integration.last_error = "Gmail authorization expired or revoked"
            await db.commit()
        raise AppError(
            code="GMAIL_AUTH_ERROR",
            message="Gmail authorization error",
            status_code=status.HTTP_401_UNAUTHORIZED,
        ) from exc

    stats = {"processed": 0, "matched": 0, "needs_review": 0, "duplicates": 0}
    now = utcnow()

    for mid in msg_ids:
        existing_msg = (
            await db.execute(
                select(EmailRecord.id).where(
                    EmailRecord.user_id == user_id,
                    EmailRecord.gmail_message_id == mid,
                )
            )
        ).scalar_one_or_none()
        if existing_msg is not None:
            stats["duplicates"] += 1
            continue

        raw = await gmail_client.get_message(access_token, mid)
        parsed = parse_gmail_message(raw)
        classification = classify_email(parsed)
        match = await match_email_to_application(db, user_id, parsed)

        is_high_conf = (
            match.application_id is not None and match.confidence >= AUTO_MATCH_THRESHOLD
        )
        review_status = "matched" if is_high_conf else "needs_review"

        record = EmailRecord(
            user_id=user_id,
            integration_id=integration.id,
            gmail_message_id=parsed.gmail_message_id,
            gmail_thread_id=parsed.gmail_thread_id,
            sender=parsed.sender,
            subject=parsed.subject,
            received_at=parsed.received_at,
            detected_type=classification.detected_type,
            matched_application_id=match.application_id if is_high_conf else None,
            confidence=match.confidence,
            review_status=review_status,
            extracted_data={
                "snippet": parsed.snippet,
                "urls": parsed.urls,
                "match_reason": match.reason,
                "recruiter_name": parsed.recruiter_name,
                "recruiter_email": parsed.recruiter_email,
                "suggested_status": (
                    str(classification.target_status) if classification.target_status else None
                ),
            },
            processed_at=now,
        )
        db.add(record)
        await db.flush()

        if is_high_conf and match.application_id is not None:
            current_app = await get_application_detail(db, user_id, match.application_id)
            recruiter_updates: dict[str, str] = {}
            if parsed.recruiter_name and not current_app.recruiter_name:
                recruiter_updates["recruiter_name"] = parsed.recruiter_name
            if parsed.recruiter_email and not current_app.recruiter_email:
                recruiter_updates["recruiter_email"] = parsed.recruiter_email

            if classification.target_status is not None or recruiter_updates:
                await update_application(
                    db,
                    user_id,
                    match.application_id,
                    ApplicationUpdate(status=classification.target_status, **recruiter_updates),
                    event_source=JobSource.EMAIL,
                )
            else:
                db.add(
                    build_application_event(
                        user_id=user_id,
                        application_id=match.application_id,
                        event_type=classification.event_type or ApplicationEventType.EMAIL_RECEIVED,
                        title=parsed.subject or "Email received",
                        source=JobSource.EMAIL,
                        occurred_at=parsed.received_at or now,
                    )
                )
            stats["matched"] += 1
        else:
            stats["needs_review"] += 1

        stats["processed"] += 1

    if new_history_id:
        sync_state.history_id = new_history_id
    sync_state.last_checked_at = now
    integration.last_synced_at = now
    integration.last_error = None
    await db.commit()
    return stats


async def list_review_emails(db: AsyncSession, user_id: UUID) -> list[EmailRecord]:
    stmt = (
        select(EmailRecord)
        .where(EmailRecord.user_id == user_id, EmailRecord.review_status == "needs_review")
        .order_by(EmailRecord.created_at.desc())
    )
    return list((await db.execute(stmt)).scalars().all())


async def confirm_email_match(
    db: AsyncSession,
    user_id: UUID,
    email_id: UUID,
    application_id: UUID,
    confirm_status: bool = True,
) -> EmailRecord:
    record = (
        await db.execute(
            select(EmailRecord).where(
                EmailRecord.id == email_id, EmailRecord.user_id == user_id
            )
        )
    ).scalar_one_or_none()
    if record is None:
        raise AppError(
            code="RESOURCE_NOT_FOUND",
            message="Email record not found",
            status_code=status.HTTP_404_NOT_FOUND,
        )

    suggested = record.extracted_data.get("suggested_status")
    if confirm_status and suggested:
        await update_application(
            db,
            user_id,
            application_id,
            ApplicationUpdate(status=suggested),
            event_source=JobSource.EMAIL,
        )
    else:
        # Ensure application belongs to user via update_application / event
        from app.modules.applications.service import add_manual_event

        await add_manual_event(
            db,
            user_id,
            application_id,
            ApplicationEventCreate(
                event_type=ApplicationEventType.EMAIL_RECEIVED,
                title=record.subject or "Linked email",
                source=JobSource.EMAIL,
                occurred_at=record.received_at,
            ),
        )

    record.matched_application_id = application_id
    record.review_status = "processed"
    await db.commit()
    await db.refresh(record)
    return record


async def ignore_email_record(
    db: AsyncSession, user_id: UUID, email_id: UUID
) -> EmailRecord:
    record = (
        await db.execute(
            select(EmailRecord).where(
                EmailRecord.id == email_id, EmailRecord.user_id == user_id
            )
        )
    ).scalar_one_or_none()
    if record is None:
        raise AppError(
            code="RESOURCE_NOT_FOUND",
            message="Email record not found",
            status_code=status.HTTP_404_NOT_FOUND,
        )
    record.review_status = "ignored"
    await db.commit()
    await db.refresh(record)
    return record

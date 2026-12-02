from uuid import UUID

from fastapi import Cookie, Depends, Header, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import decode_token
from app.modules.users.models import User
from app.shared.exceptions import AppError

ACCESS_COOKIE_NAME = "applytrack_access"
REFRESH_COOKIE_NAME = "applytrack_refresh"


def _extract_access_token(
    authorization: str | None = Header(default=None),
    access_cookie: str | None = Cookie(default=None, alias=ACCESS_COOKIE_NAME),
) -> tuple[str, bool]:
    if authorization and authorization.lower().startswith("bearer "):
        return authorization[7:].strip(), True
    if access_cookie:
        return access_cookie, False
    raise AppError(
        code="UNAUTHENTICATED",
        message="Authentication required",
        status_code=status.HTTP_401_UNAUTHORIZED,
    )


async def get_current_user(
    extracted: tuple[str, bool] = Depends(_extract_access_token),
    db: AsyncSession = Depends(get_db),
) -> User:
    """Resolve and validate the authenticated user from JWT."""
    token, is_bearer = extracted
    expected = ("access", "extension") if is_bearer else "access"
    payload = decode_token(token, expected_type=expected)
    try:
        user_id = UUID(payload.sub)
    except ValueError as exc:
        raise AppError(
            code="INVALID_TOKEN",
            message="Invalid subject in token",
            status_code=status.HTTP_401_UNAUTHORIZED,
        ) from exc

    result = await db.execute(select(User).where(User.id == user_id, User.is_active.is_(True)))
    user = result.scalar_one_or_none()
    if user is None:
        raise AppError(
            code="UNAUTHENTICATED",
            message="User not found or inactive",
            status_code=status.HTTP_401_UNAUTHORIZED,
        )
    return user

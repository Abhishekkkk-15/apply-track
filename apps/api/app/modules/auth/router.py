from fastapi import APIRouter, Cookie, Depends, Query, Response, status
from fastapi.responses import RedirectResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.core.dependencies import (
    ACCESS_COOKIE_NAME,
    REFRESH_COOKIE_NAME,
    get_current_user,
)
from app.core.security import EXTENSION_TOKEN_EXPIRE_DAYS, create_extension_token
from app.modules.auth.schemas import (
    ExtensionTokenResponse,
    TokenRefreshResponse,
    UserMeResponse,
)
from app.modules.auth.service import (
    GoogleOAuthClient,
    HttpxGoogleOAuthClient,
    authenticate_google_user,
    build_google_login_url,
    refresh_user_session,
)
from app.modules.users.models import User

router = APIRouter(prefix="/auth", tags=["auth"])


def get_google_oauth_client() -> GoogleOAuthClient:
    """Dependency provider for Google OAuth client (overridable in tests)."""
    return HttpxGoogleOAuthClient()


def _set_auth_cookies(response: Response, access_token: str, refresh_token: str) -> None:
    settings = get_settings()
    is_prod = settings.environment == "production"
    response.set_cookie(
        key=ACCESS_COOKIE_NAME,
        value=access_token,
        httponly=True,
        secure=is_prod,
        samesite="lax",
        max_age=settings.access_token_expire_minutes * 60,
        path="/",
    )
    response.set_cookie(
        key=REFRESH_COOKIE_NAME,
        value=refresh_token,
        httponly=True,
        secure=is_prod,
        samesite="lax",
        max_age=settings.refresh_token_expire_days * 86400,
        path="/api/v1/auth",
    )


@router.get("/google/login")
async def google_login() -> RedirectResponse:
    return RedirectResponse(url=build_google_login_url(), status_code=status.HTTP_302_FOUND)


@router.get("/google/callback")
async def google_callback(
    code: str = Query(...),
    state: str = Query(...),
    db: AsyncSession = Depends(get_db),
    oauth_client: GoogleOAuthClient = Depends(get_google_oauth_client),
) -> RedirectResponse:
    settings = get_settings()
    _, access_token, refresh_token = await authenticate_google_user(
        db=db, oauth_client=oauth_client, code=code, state=state
    )
    redirect = RedirectResponse(
        url=f"{settings.frontend_url}/dashboard", status_code=status.HTTP_302_FOUND
    )
    _set_auth_cookies(redirect, access_token, refresh_token)
    return redirect


@router.post("/refresh", response_model=TokenRefreshResponse)
async def refresh_session(
    response: Response,
    refresh_token: str | None = Cookie(default=None, alias=REFRESH_COOKIE_NAME),
    db: AsyncSession = Depends(get_db),
) -> TokenRefreshResponse:
    access_token, new_refresh_token = await refresh_user_session(db=db, refresh_token=refresh_token)
    _set_auth_cookies(response, access_token, new_refresh_token)
    return TokenRefreshResponse(access_token=access_token)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(response: Response) -> None:
    response.delete_cookie(key=ACCESS_COOKIE_NAME, path="/")
    response.delete_cookie(key=REFRESH_COOKIE_NAME, path="/api/v1/auth")


@router.get("/me", response_model=UserMeResponse)
async def get_me(current_user: User = Depends(get_current_user)) -> User:
    return current_user


@router.post("/extension-token", response_model=ExtensionTokenResponse)
async def issue_extension_token(
    current_user: User = Depends(get_current_user),
) -> ExtensionTokenResponse:
    """Issue a 30-day Bearer token scoped to the authenticated user for the Chrome extension."""
    token = create_extension_token(current_user.id)
    return ExtensionTokenResponse(
        access_token=token,
        expires_in_days=EXTENSION_TOKEN_EXPIRE_DAYS,
    )

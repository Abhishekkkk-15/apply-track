from datetime import UTC, datetime, timedelta
from typing import Literal
from uuid import UUID

import jwt
from fastapi import status
from pydantic import BaseModel

from app.core.config import get_settings
from app.shared.exceptions import AppError

TokenType = Literal["access", "refresh", "oauth_state"]


class TokenPayload(BaseModel):
    sub: str
    type: TokenType
    exp: int


def _encode_jwt(subject: str, token_type: TokenType, expires_delta: timedelta) -> str:
    settings = get_settings()
    expire = datetime.now(UTC) + expires_delta
    payload = {"sub": subject, "type": token_type, "exp": int(expire.timestamp())}
    return jwt.encode(payload, settings.secret_key, algorithm="HS256")


def create_access_token(user_id: UUID) -> str:
    settings = get_settings()
    return _encode_jwt(
        str(user_id), "access", timedelta(minutes=settings.access_token_expire_minutes)
    )


def create_refresh_token(user_id: UUID) -> str:
    settings = get_settings()
    return _encode_jwt(
        str(user_id), "refresh", timedelta(days=settings.refresh_token_expire_days)
    )


def create_oauth_state_token(nonce: str) -> str:
    return _encode_jwt(nonce, "oauth_state", timedelta(minutes=10))


def decode_token(token: str, expected_type: TokenType) -> TokenPayload:
    settings = get_settings()
    try:
        raw = jwt.decode(token, settings.secret_key, algorithms=["HS256"])
        payload = TokenPayload(**raw)
    except jwt.PyJWTError as exc:
        raise AppError(
            code="INVALID_TOKEN",
            message="Invalid or expired token",
            status_code=status.HTTP_401_UNAUTHORIZED,
        ) from exc

    if payload.type != expected_type:
        raise AppError(
            code="INVALID_TOKEN_TYPE",
            message="Unexpected token type",
            status_code=status.HTTP_401_UNAUTHORIZED,
        )
    return payload

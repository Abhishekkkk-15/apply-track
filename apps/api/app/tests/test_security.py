from uuid import uuid4

import pytest

from app.core.encryption import decrypt_token, encrypt_token
from app.core.security import (
    create_access_token,
    create_oauth_state_token,
    create_refresh_token,
    decode_token,
)
from app.shared.exceptions import AppError


def test_access_and_refresh_token_round_trip() -> None:
    user_id = uuid4()
    access = create_access_token(user_id)
    refresh = create_refresh_token(user_id)

    assert decode_token(access, "access").sub == str(user_id)
    assert decode_token(refresh, "refresh").sub == str(user_id)

    with pytest.raises(AppError) as exc_info:
        decode_token(refresh, "access")
    assert exc_info.value.status_code == 401


def test_oauth_state_token_round_trip() -> None:
    state = create_oauth_state_token("nonce-123")
    assert decode_token(state, "oauth_state").sub == "nonce-123"


def test_encrypt_and_decrypt_token_round_trip() -> None:
    secret = "ya29.a0AfH6SMBx-oauth-secret-token"
    encrypted = encrypt_token(secret)
    assert encrypted != secret
    assert decrypt_token(encrypted) == secret

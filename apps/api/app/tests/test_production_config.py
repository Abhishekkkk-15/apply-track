from uuid import uuid4

import pytest
from cryptography.fernet import Fernet

from app.core.config import DEFAULT_SECRET_KEY, Settings, get_settings
from app.core.encryption import decrypt_token, encrypt_token
from app.core.security import create_access_token, decode_token
from app.main import create_app


def _valid_fernet_key() -> str:
    return Fernet.generate_key().decode("utf-8")


def test_production_rejects_default_secret_key() -> None:
    s = Settings(
        environment="production",
        secret_key=DEFAULT_SECRET_KEY,
        encryption_key=_valid_fernet_key(),
    )
    with pytest.raises(ValueError, match="SECRET_KEY"):
        s.validate_production_security()


def test_production_rejects_empty_secret_key() -> None:
    s = Settings(
        environment="production",
        secret_key="   ",
        encryption_key=_valid_fernet_key(),
    )
    with pytest.raises(ValueError, match="SECRET_KEY"):
        s.validate_production_security()


def test_production_rejects_weak_secret_key() -> None:
    short_s = Settings(
        environment="production",
        secret_key="short-secret",
        encryption_key=_valid_fernet_key(),
    )
    with pytest.raises(ValueError, match="SECRET_KEY"):
        short_s.validate_production_security()

    low_entropy_s = Settings(
        environment="production",
        secret_key="a" * 40,
        encryption_key=_valid_fernet_key(),
    )
    with pytest.raises(ValueError, match="SECRET_KEY"):
        low_entropy_s.validate_production_security()


def test_production_rejects_missing_encryption_key() -> None:
    s = Settings(
        environment="production",
        secret_key="xK9#mP2$vL7@qR4!nW8^zB3&jF6*cT1+",
        encryption_key="",
    )
    with pytest.raises(ValueError, match="ENCRYPTION_KEY"):
        s.validate_production_security()


def test_production_rejects_malformed_encryption_key() -> None:
    s = Settings(
        environment="production",
        secret_key="xK9#mP2$vL7@qR4!nW8^zB3&jF6*cT1+",
        encryption_key="not-a-valid-fernet-key",
    )
    with pytest.raises(ValueError, match="ENCRYPTION_KEY"):
        s.validate_production_security()


def test_production_accepts_valid_independent_secrets() -> None:
    s = Settings(
        environment="production",
        secret_key="xK9#mP2$vL7@qR4!nW8^zB3&jF6*cT1+",
        encryption_key=_valid_fernet_key(),
    )
    s.validate_production_security()


def test_development_and_test_environments_remain_compatible() -> None:
    for env in ("development", "test"):
        s = Settings(environment=env)
        s.validate_production_security()


def test_jwt_and_encryption_round_trip_compatible() -> None:
    uid = uuid4()
    token = create_access_token(uid)
    payload = decode_token(token, expected_type="access")
    assert payload.sub == str(uid)

    cipher = encrypt_token("oauth-secret-value")
    assert decrypt_token(cipher) == "oauth-secret-value"


def test_create_app_fails_startup_on_invalid_production_config(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("ENVIRONMENT", "production")
    monkeypatch.setenv("SECRET_KEY", DEFAULT_SECRET_KEY)
    monkeypatch.setenv("ENCRYPTION_KEY", "")
    get_settings.cache_clear()
    try:
        with pytest.raises(ValueError, match="SECRET_KEY"):
            create_app()
    finally:
        get_settings.cache_clear()

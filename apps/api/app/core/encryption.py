import base64
import hashlib

from cryptography.fernet import Fernet, InvalidToken
from fastapi import status

from app.core.config import get_settings
from app.shared.exceptions import AppError


def _get_fernet() -> Fernet:
    settings = get_settings()
    if settings.encryption_key:
        key_bytes = settings.encryption_key.encode("utf-8")
    else:
        # Derive a deterministic 32-byte Fernet key from secret_key in dev/test when unset.
        digest = hashlib.sha256(settings.secret_key.encode("utf-8")).digest()
        key_bytes = base64.urlsafe_b64encode(digest)
    return Fernet(key_bytes)


def encrypt_token(plaintext: str) -> str:
    """Encrypt an OAuth token at rest."""
    return _get_fernet().encrypt(plaintext.encode("utf-8")).decode("utf-8")


def decrypt_token(ciphertext: str) -> str:
    """Decrypt an OAuth token stored at rest."""
    try:
        return _get_fernet().decrypt(ciphertext.encode("utf-8")).decode("utf-8")
    except InvalidToken as exc:
        raise AppError(
            code="TOKEN_DECRYPTION_FAILED",
            message="Failed to decrypt stored credential",
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        ) from exc

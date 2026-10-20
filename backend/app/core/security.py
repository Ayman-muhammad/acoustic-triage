"""Password hashing, JWT issuing/verification, and opaque token utilities.

Design notes
------------
* Passwords use Argon2id via ``pwdlib``. The library generates a salt and
  encodes all parameters into the hash string, so no separate salt column
  is needed.
* Access tokens are short-lived JWTs signed with ``SECRET_KEY`` using HS256.
  They carry ``sub`` (user id), ``role``, ``type`` (``access``), ``iat``,
  ``exp``, and ``jti``. Verification rejects any token whose ``type`` is not
  ``access``.
* Refresh tokens are 64 random bytes, URL-safe encoded. Only a SHA-256 hash
  of the token is stored in the database. SHA-256 is sufficient here because
  the token already has 512 bits of entropy; Argon2 would be overkill and
  slow down every refresh.
* Device API keys use the same hashing approach as refresh tokens, for the
  same reason: the key already has high entropy, so a fast hash is
  sufficient and it keeps ingestion latency low.
* All comparisons of secrets use ``secrets.compare_digest`` to avoid timing
  side channels.
"""

from __future__ import annotations

import hashlib
import hmac
import secrets
import uuid
from datetime import UTC, datetime, timedelta
from typing import Any

import jwt
from jwt.exceptions import InvalidTokenError as JWTError
from pwdlib import PasswordHash

from app.core.config import get_settings
from app.core.constants import TokenType
from app.core.errors import UnauthorizedError

_password_hash = PasswordHash.recommended()


# ---------------------------------------------------------------------------
# Passwords
# ---------------------------------------------------------------------------
def hash_password(plaintext: str) -> str:
    """Return an Argon2id hash suitable for storage."""
    return _password_hash.hash(plaintext)


def verify_password(plaintext: str, stored_hash: str) -> bool:
    """Constant-time password verification.

    Returns ``False`` on any exception so that a malformed stored hash does
    not leak whether the user exists or the password was right.
    """
    try:
        return _password_hash.verify(plaintext, stored_hash)
    except Exception:
        return False


# ---------------------------------------------------------------------------
# Access tokens
# ---------------------------------------------------------------------------
_ACCESS_TOKEN_ALGORITHM = "HS256"


def create_access_token(
    *, user_id: str, role: str, expires_minutes: int | None = None
) -> tuple[str, datetime]:
    """Return ``(encoded_jwt, expires_at_utc)``."""
    settings = get_settings()
    if expires_minutes is None:
        expires_minutes = settings.access_token_expire_minutes

    now = datetime.now(tz=UTC)
    expires_at = now + timedelta(minutes=expires_minutes)

    payload: dict[str, Any] = {
        "sub": user_id,
        "role": role,
        "type": TokenType.ACCESS.value,
        "iat": int(now.timestamp()),
        "exp": int(expires_at.timestamp()),
        "jti": uuid.uuid4().hex,
    }
    token = jwt.encode(
        payload,
        settings.secret_key.get_secret_value(),
        algorithm=_ACCESS_TOKEN_ALGORITHM,
    )
    return token, expires_at


def decode_access_token(token: str) -> dict[str, Any]:
    """Verify and decode an access JWT.

    Raises ``UnauthorizedError`` on any failure. Never returns a token whose
    ``type`` is not ``access``.
    """
    settings = get_settings()
    try:
        payload = jwt.decode(
            token,
            settings.secret_key.get_secret_value(),
            algorithms=[_ACCESS_TOKEN_ALGORITHM],
            options={"require": ["sub", "exp", "iat", "type"]},
        )
    except JWTError as exc:
        raise UnauthorizedError("Invalid or expired access token") from exc

    if payload.get("type") != TokenType.ACCESS.value:
        raise UnauthorizedError("Invalid token type")

    return payload


# ---------------------------------------------------------------------------
# Refresh tokens
# ---------------------------------------------------------------------------
_REFRESH_TOKEN_BYTES = 64


def generate_refresh_token() -> str:
    """Return a URL-safe opaque refresh token with 512 bits of entropy."""
    return secrets.token_urlsafe(_REFRESH_TOKEN_BYTES)


def hash_refresh_token(token: str) -> str:
    """Return the hex-encoded SHA-256 of the token.

    SHA-256 is appropriate because the token is already high-entropy. Do not
    use Argon2 for opaque tokens: it slows down refresh for no security gain.
    """
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def constant_time_equals(a: str, b: str) -> bool:
    return hmac.compare_digest(a.encode("utf-8"), b.encode("utf-8"))


# ---------------------------------------------------------------------------
# CSRF
# ---------------------------------------------------------------------------
def generate_csrf_token() -> str:
    """Return a URL-safe CSRF token (256 bits)."""
    return secrets.token_urlsafe(32)


# ---------------------------------------------------------------------------
# Device API keys
# ---------------------------------------------------------------------------
_DEVICE_KEY_BYTES = 48


def generate_device_key() -> str:
    """Return a URL-safe device API key with 384 bits of entropy.

    The key is shown to the admin exactly once at registration. Only its
    SHA-256 hash is stored, using ``hash_refresh_token`` for the same reason:
    the raw key is already high-entropy, so a fast hash is correct.
    """
    return secrets.token_urlsafe(_DEVICE_KEY_BYTES)
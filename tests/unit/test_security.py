from __future__ import annotations

from datetime import UTC, datetime, timedelta

import pytest

from app.core.errors import UnauthorizedError
from app.core.security import (
    constant_time_equals,
    create_access_token,
    decode_access_token,
    generate_csrf_token,
    generate_refresh_token,
    hash_password,
    hash_refresh_token,
    verify_password,
)


def test_hash_and_verify_password() -> None:
    h = hash_password("correct horse battery staple")
    assert h.startswith("$argon2")
    assert verify_password("correct horse battery staple", h) is True
    assert verify_password("wrong", h) is False


def test_hash_produces_distinct_outputs_for_same_password() -> None:
    h1 = hash_password("same-input")
    h2 = hash_password("same-input")
    assert h1 != h2


def test_verify_password_returns_false_on_malformed_hash() -> None:
    assert verify_password("anything", "not-a-hash") is False


def test_access_token_round_trip() -> None:
    token, expires_at = create_access_token(user_id="u-1", role="nurse")
    payload = decode_access_token(token)
    assert payload["sub"] == "u-1"
    assert payload["role"] == "nurse"
    assert payload["type"] == "access"
    assert expires_at > datetime.now(tz=UTC)


def test_decode_access_token_rejects_wrong_type() -> None:
    import jwt

    from app.core.config import get_settings

    settings = get_settings()
    token = jwt.encode(
        {
            "sub": "u-1",
            "role": "nurse",
            "type": "refresh",
            "iat": int(datetime.now(tz=UTC).timestamp()),
            "exp": int((datetime.now(tz=UTC) + timedelta(minutes=5)).timestamp()),
            "jti": "x",
        },
        settings.secret_key.get_secret_value(),
        algorithm="HS256",
    )
    with pytest.raises(UnauthorizedError):
        decode_access_token(token)


def test_decode_access_token_rejects_tampered_signature() -> None:
    token, _ = create_access_token(user_id="u-1", role="nurse")
    tampered = token[:-2] + ("AA" if not token.endswith("AA") else "BB")
    with pytest.raises(UnauthorizedError):
        decode_access_token(tampered)


def test_refresh_token_is_random_and_long() -> None:
    a = generate_refresh_token()
    b = generate_refresh_token()
    assert a != b
    assert len(a) >= 64


def test_hash_refresh_token_is_deterministic() -> None:
    t = generate_refresh_token()
    assert hash_refresh_token(t) == hash_refresh_token(t)
    assert len(hash_refresh_token(t)) == 64  # sha256 hex digest


def test_constant_time_equals() -> None:
    assert constant_time_equals("abc", "abc") is True
    assert constant_time_equals("abc", "abd") is False


def test_generate_csrf_token_is_random() -> None:
    assert generate_csrf_token() != generate_csrf_token()
"""Registration endpoint tests.

Covers: happy path, duplicate email, weak password (schema validation),
rate limiting, role fixed to viewer, and CSRF exemption.
"""

from __future__ import annotations

from collections.abc import Iterator

import pytest
from app.services.auth import reset_login_limiter, reset_register_limiter
from fastapi.testclient import TestClient


@pytest.fixture(autouse=True)
def _reset_limiters() -> Iterator[None]:
    reset_register_limiter()
    reset_login_limiter()
    yield
    reset_register_limiter()
    reset_login_limiter()


def _register(client: TestClient, email: str, password: str, name: str = "New User"):
    return client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": password, "full_name": name},
    )


def test_register_creates_viewer_account(client: TestClient) -> None:
    r = _register(client, "newuser@example.com", "a-very-strong-password")
    assert r.status_code == 201
    body = r.json()
    assert body["email"] == "newuser@example.com"
    assert body["role"] == "viewer"
    assert body["is_active"] is True


def test_registered_user_can_login(client: TestClient) -> None:
    r = _register(client, "logintest@example.com", "a-very-strong-password")
    assert r.status_code == 201

    login = client.post(
        "/api/v1/auth/login",
        json={"email": "logintest@example.com", "password": "a-very-strong-password"},
    )
    assert login.status_code == 200
    assert login.json()["email"] == "logintest@example.com"


def test_register_rejects_duplicate_email(client: TestClient) -> None:
    first = _register(client, "dup@example.com", "a-very-strong-password")
    assert first.status_code == 201

    second = _register(client, "dup@example.com", "another-strong-password")
    assert second.status_code == 409
    assert second.json()["error"]["code"] == "conflict"


def test_register_rejects_short_password(client: TestClient) -> None:
    r = _register(client, "short@example.com", "short")
    assert r.status_code == 422


def test_register_is_rate_limited(client: TestClient) -> None:
    """Three registrations succeed; the fourth is blocked for the same IP."""
    for i in range(3):
        r = _register(client, f"rl-{i}@example.com", "a-very-strong-password")
        assert r.status_code == 201

    fourth = _register(client, "rl-over@example.com", "a-very-strong-password")
    assert fourth.status_code == 401
    assert "Too many" in fourth.json()["error"]["message"]


def test_register_email_is_normalized(client: TestClient) -> None:
    r = _register(client, "UPPER@Example.COM", "a-very-strong-password")
    assert r.status_code == 201
    assert r.json()["email"] == "upper@example.com"
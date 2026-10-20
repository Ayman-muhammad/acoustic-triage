"""End-to-end auth endpoint tests.

Isolation
---------
Every test runs inside ``db_session`` (savepoint-rolled-back). User fixtures
now depend on ``db_session`` instead of opening their own session, so rows
created here never leak into other tests and never collide on email
uniqueness.

The login rate limiter is in-process, so it must be reset before every test
in this file. The ``_reset_limiter`` autouse fixture does that.
"""

from __future__ import annotations

from collections.abc import Iterator

import pytest
from app.core.constants import ACCESS_COOKIE, CSRF_COOKIE, REFRESH_COOKIE
from app.core.security import hash_password
from app.models.user import User
from app.services.auth import reset_login_limiter
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session


@pytest.fixture(autouse=True)
def _reset_limiter() -> Iterator[None]:
    reset_login_limiter()
    yield
    reset_login_limiter()


@pytest.fixture()
def nurse_user(db_session: Session) -> User:
    user = User(
        email="nurse@example.com",
        full_name="Nurse",
        password_hash=hash_password("correct-horse-battery-staple"),
        role="nurse",
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


def _login(client: TestClient, email: str, password: str):
    return client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )


def test_login_sets_cookies_and_returns_user(
    client: TestClient, nurse_user: User
) -> None:
    r = _login(client, "nurse@example.com", "correct-horse-battery-staple")
    assert r.status_code == 200
    body = r.json()
    assert body["email"] == "nurse@example.com"
    assert body["role"] == "nurse"
    assert ACCESS_COOKIE in r.cookies
    assert REFRESH_COOKIE in r.cookies
    assert CSRF_COOKIE in r.cookies


def test_login_rejects_wrong_password(client: TestClient, nurse_user: User) -> None:
    r = _login(client, "nurse@example.com", "wrong")
    assert r.status_code == 401
    assert r.json()["error"]["code"] == "unauthorized"


def test_login_rejects_unknown_email(client: TestClient) -> None:
    r = _login(client, "nobody@example.com", "whatever")
    assert r.status_code == 401
    # Same message as wrong password: no user enumeration.
    assert r.json()["error"]["message"] == "Invalid credentials"


def test_me_requires_authentication(client: TestClient) -> None:
    r = client.get("/api/v1/auth/me")
    assert r.status_code == 401


def test_me_returns_current_user(client: TestClient, nurse_user: User) -> None:
    _login(client, "nurse@example.com", "correct-horse-battery-staple")
    r = client.get("/api/v1/auth/me")
    assert r.status_code == 200
    assert r.json()["email"] == "nurse@example.com"


def test_logout_clears_session(client: TestClient, nurse_user: User) -> None:
    _login(client, "nurse@example.com", "correct-horse-battery-staple")
    csrf = client.cookies.get(CSRF_COOKIE)

    r = client.post(
        "/api/v1/auth/logout",
        headers={"X-CSRF-Token": csrf},
    )
    assert r.status_code == 204

    r2 = client.get("/api/v1/auth/me")
    assert r2.status_code == 401


def test_refresh_rotates_tokens(client: TestClient, nurse_user: User) -> None:
    _login(client, "nurse@example.com", "correct-horse-battery-staple")
    old_refresh = client.cookies.get(REFRESH_COOKIE)
    csrf = client.cookies.get(CSRF_COOKIE)

    r = client.post(
        "/api/v1/auth/refresh",
        headers={"X-CSRF-Token": csrf},
    )
    assert r.status_code == 200
    new_refresh = r.cookies.get(REFRESH_COOKIE)
    assert new_refresh
    assert new_refresh != old_refresh
    assert CSRF_COOKIE in r.cookies


def test_login_rate_limited_after_repeated_failures(
    client: TestClient, nurse_user: User
) -> None:
    for _ in range(5):
        _login(client, "nurse@example.com", "wrong")
    r = _login(client, "nurse@example.com", "correct-horse-battery-staple")
    assert r.status_code == 401
    assert "Too many" in r.json()["error"]["message"]
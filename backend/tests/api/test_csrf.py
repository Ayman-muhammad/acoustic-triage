"""CSRF enforcement tests."""

from __future__ import annotations

import pytest
from app.core.security import hash_password
from app.models.user import User
from app.services.auth import reset_login_limiter
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session


@pytest.fixture(autouse=True)
def _reset_limiter() -> None:
    reset_login_limiter()


@pytest.fixture()
def admin_user(db_session: Session) -> User:
    user = User(
        email="csrf-admin@example.com",
        full_name="Admin",
        password_hash=hash_password("csrf-password-1234"),
        role="admin",
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


def _login(client: TestClient) -> None:
    r = client.post(
        "/api/v1/auth/login",
        json={"email": "csrf-admin@example.com", "password": "csrf-password-1234"},
    )
    assert r.status_code == 200


def test_state_changing_request_without_csrf_header_is_rejected(
    client: TestClient, admin_user: User
) -> None:
    _login(client)
    # Deliberately omit X-CSRF-Token.
    r = client.post(
        "/api/v1/users",
        json={
            "email": "x@example.com",
            "password": "unused-password-1",
            "full_name": "X",
            "role": "viewer",
        },
    )
    assert r.status_code == 403
    assert r.json()["error"]["code"] == "csrf_failure"


def test_state_changing_request_with_mismatched_csrf_is_rejected(
    client: TestClient, admin_user: User
) -> None:
    _login(client)
    r = client.post(
        "/api/v1/users",
        json={
            "email": "y@example.com",
            "password": "unused-password-2",
            "full_name": "Y",
            "role": "viewer",
        },
        headers={"X-CSRF-Token": "not-the-cookie-value"},
    )
    assert r.status_code == 403


def test_bearer_token_bypasses_csrf(
    client: TestClient, admin_user: User
) -> None:
    r = client.post(
        "/api/v1/auth/login",
        json={"email": "csrf-admin@example.com", "password": "csrf-password-1234"},
    )
    assert r.status_code == 200
    # Mint a bearer token directly with the same secret used by the app.
    from app.core.security import create_access_token

    token, _ = create_access_token(user_id=admin_user.id, role=admin_user.role)
    r = client.post(
        "/api/v1/users",
        json={
            "email": "z@example.com",
            "password": "unused-password-3",
            "full_name": "Z",
            "role": "viewer",
        },
        headers={"Authorization": f"Bearer {token}"},
    )
    # 201 or 409 (if user already exists from another test) both prove
    # that CSRF did not block the request.
    assert r.status_code in (201, 409)
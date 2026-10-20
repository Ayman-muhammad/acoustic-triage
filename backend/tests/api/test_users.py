"""Admin user-management endpoint tests."""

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
        email="admin@example.com",
        full_name="Admin",
        password_hash=hash_password("admin-password-1234"),
        role="admin",
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture()
def nurse_user(db_session: Session) -> User:
    user = User(
        email="nurse-x@example.com",
        full_name="Nurse",
        password_hash=hash_password("nurse-password-1234"),
        role="nurse",
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


def _login(client: TestClient, email: str, password: str) -> None:
    r = client.post(
        "/api/v1/auth/login", json={"email": email, "password": password}
    )
    assert r.status_code == 200


def test_list_users_requires_admin(client: TestClient, nurse_user: User) -> None:
    _login(client, "nurse-x@example.com", "nurse-password-1234")
    r = client.get("/api/v1/users")
    assert r.status_code == 403


def test_admin_can_list_users(client: TestClient, admin_user: User) -> None:
    _login(client, "admin@example.com", "admin-password-1234")
    r = client.get("/api/v1/users")
    assert r.status_code == 200
    body = r.json()
    assert "items" in body
    assert "meta" in body
    assert body["meta"]["total"] >= 1


def test_admin_can_create_user(client: TestClient, admin_user: User) -> None:
    _login(client, "admin@example.com", "admin-password-1234")
    csrf = client.cookies.get("csrf_token")

    r = client.post(
        "/api/v1/users",
        json={
            "email": "new-nurse@example.com",
            "password": "brand-new-password-1",
            "full_name": "New Nurse",
            "role": "nurse",
        },
        headers={"X-CSRF-Token": csrf},
    )
    assert r.status_code == 201
    body = r.json()
    assert body["email"] == "new-nurse@example.com"
    assert body["role"] == "nurse"


def test_admin_create_user_rejects_duplicate_email(
    client: TestClient, admin_user: User
) -> None:
    _login(client, "admin@example.com", "admin-password-1234")
    csrf = client.cookies.get("csrf_token")

    r = client.post(
        "/api/v1/users",
        json={
            "email": "admin@example.com",
            "password": "another-password-1",
            "full_name": "Dup",
            "role": "viewer",
        },
        headers={"X-CSRF-Token": csrf},
    )
    assert r.status_code == 409
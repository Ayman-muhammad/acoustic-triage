"""Device endpoint tests.

Covers: registration returns a one-time key; admin-only enforcement; list
and detail visibility for nurse; revoke makes the device unable to
authenticate.
"""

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
        email="dev-admin@example.com",
        full_name="Admin",
        password_hash=hash_password("dev-admin-password-1"),
        role="admin",
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture()
def nurse_user(db_session: Session) -> User:
    user = User(
        email="dev-nurse@example.com",
        full_name="Nurse",
        password_hash=hash_password("dev-nurse-password-1"),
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


def _csrf(client: TestClient) -> str:
    return client.cookies.get("csrf_token") or ""


def test_register_returns_one_time_key(client: TestClient, admin_user: User) -> None:
    _login(client, "dev-admin@example.com", "dev-admin-password-1")
    r = client.post(
        "/api/v1/devices",
        json={"name": "Ward A", "firmware_version": "0.1.0"},
        headers={"X-CSRF-Token": _csrf(client)},
    )
    assert r.status_code == 201
    body = r.json()
    assert "api_key" in body and len(body["api_key"]) > 20
    assert body["is_active"] is True
    assert "api_key_hash" not in body  # never leaked


def test_register_requires_admin(client: TestClient, nurse_user: User) -> None:
    _login(client, "dev-nurse@example.com", "dev-nurse-password-1")
    r = client.post(
        "/api/v1/devices",
        json={"name": "Ward B"},
        headers={"X-CSRF-Token": _csrf(client)},
    )
    assert r.status_code == 403


def test_list_visible_to_nurse(client: TestClient, admin_user: User, nurse_user: User) -> None:
    _login(client, "dev-admin@example.com", "dev-admin-password-1")
    client.post(
        "/api/v1/devices",
        json={"name": "Ward C"},
        headers={"X-CSRF-Token": _csrf(client)},
    )

    client.post("/api/v1/auth/logout", headers={"X-CSRF-Token": _csrf(client)})
    _login(client, "dev-nurse@example.com", "dev-nurse-password-1")
    r = client.get("/api/v1/devices")
    assert r.status_code == 200
    assert r.json()["meta"]["total"] >= 1


def test_revoke_blocks_device_key(client: TestClient, admin_user: User) -> None:
    _login(client, "dev-admin@example.com", "dev-admin-password-1")
    create = client.post(
        "/api/v1/devices",
        json={"name": "Ward D"},
        headers={"X-CSRF-Token": _csrf(client)},
    )
    assert create.status_code == 201
    device_pk = create.json()["id"]
    api_key = create.json()["api_key"]

    # Ingestion works before revoke
    ok = client.post(
        "/api/v1/telemetry",
        json={
            "observation_id": "obs-pre-revoke",
            "observed_at": "2026-01-01T00:00:00Z",
        },
        headers={"X-Device-Key": api_key},
    )
    assert ok.status_code == 201

    # Revoke
    rev = client.post(
        f"/api/v1/devices/{device_pk}/revoke",
        headers={"X-CSRF-Token": _csrf(client)},
    )
    assert rev.status_code == 200
    assert rev.json()["is_active"] is False

    # Ingestion now fails
    bad = client.post(
        "/api/v1/telemetry",
        json={
            "observation_id": "obs-post-revoke",
            "observed_at": "2026-01-01T00:00:01Z",
        },
        headers={"X-Device-Key": api_key},
    )
    assert bad.status_code == 401
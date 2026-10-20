"""Triage workflow tests.

Covers: enqueue, transitions, invalid transitions, and permission gates.

Isolation
---------
Every test runs inside ``db_session`` (savepoint-rolled-back). The
``seeded_observation`` fixture uses the same ``db_session`` so that the
device row it creates is visible to the test and is rolled back at teardown.

Transition path
---------------
Because transitions are append-only, the transition endpoint is keyed on
the observation, not the triage record. Tests below reflect that.
"""

from __future__ import annotations

from collections.abc import Iterator

import pytest
from app.core.security import generate_device_key, hash_password, hash_refresh_token
from app.models.device import Device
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
def admin_user(db_session: Session) -> User:
    user = User(
        email="tri-admin@example.com",
        full_name="Admin",
        password_hash=hash_password("tri-admin-password-1"),
        role="admin",
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture()
def viewer_user(db_session: Session) -> User:
    user = User(
        email="tri-viewer@example.com",
        full_name="Viewer",
        password_hash=hash_password("tri-viewer-password-1"),
        role="viewer",
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture()
def seeded_observation(
    client: TestClient, admin_user: User, db_session: Session
) -> str:
    """Create a device and one observation, return the observation id."""
    api_key = generate_device_key()
    device = Device(
        device_id="tri-device-1",
        name="Test",
        api_key_hash=hash_refresh_token(api_key),
    )
    db_session.add(device)
    db_session.commit()
    db_session.refresh(device)

    create = client.post(
        "/api/v1/telemetry",
        json={
            "observation_id": "tri-o-1",
            "observed_at": "2026-01-01T00:00:00Z",
        },
        headers={"X-Device-Key": api_key},
    )
    assert create.status_code == 201
    return create.json()["id"]


def _login(client: TestClient, email: str, password: str) -> None:
    r = client.post(
        "/api/v1/auth/login", json={"email": email, "password": password}
    )
    assert r.status_code == 200


def _csrf(client: TestClient) -> str:
    return client.cookies.get("csrf_token") or ""


def test_enqueue_requires_reviewer_role(
    client: TestClient, viewer_user: User, seeded_observation: str
) -> None:
    _login(client, "tri-viewer@example.com", "tri-viewer-password-1")
    r = client.post(
        "/api/v1/triage",
        json={"observation_id": seeded_observation, "notes": "review"},
        headers={"X-CSRF-Token": _csrf(client)},
    )
    assert r.status_code == 403


def test_enqueue_creates_pending_record(
    client: TestClient, admin_user: User, seeded_observation: str
) -> None:
    _login(client, "tri-admin@example.com", "tri-admin-password-1")
    r = client.post(
        "/api/v1/triage",
        json={"observation_id": seeded_observation, "notes": "please review"},
        headers={"X-CSRF-Token": _csrf(client)},
    )
    assert r.status_code == 201
    body = r.json()
    assert body["status"] == "pending"
    assert body["observation_id"] == seeded_observation


def test_valid_transition_pending_to_reviewed(
    client: TestClient, admin_user: User, seeded_observation: str
) -> None:
    _login(client, "tri-admin@example.com", "tri-admin-password-1")
    client.post(
        "/api/v1/triage",
        json={"observation_id": seeded_observation, "notes": ""},
        headers={"X-CSRF-Token": _csrf(client)},
    )

    r = client.post(
        f"/api/v1/triage/observation/{seeded_observation}/transition",
        json={"status": "reviewed", "notes": "looks fine"},
        headers={"X-CSRF-Token": _csrf(client)},
    )
    assert r.status_code == 200
    assert r.json()["status"] == "reviewed"


def test_invalid_transition_terminal_to_anything(
    client: TestClient, admin_user: User, seeded_observation: str
) -> None:
    _login(client, "tri-admin@example.com", "tri-admin-password-1")
    client.post(
        "/api/v1/triage",
        json={"observation_id": seeded_observation, "notes": ""},
        headers={"X-CSRF-Token": _csrf(client)},
    )

    # Move to a terminal state.
    move = client.post(
        f"/api/v1/triage/observation/{seeded_observation}/transition",
        json={"status": "dismissed", "notes": ""},
        headers={"X-CSRF-Token": _csrf(client)},
    )
    assert move.status_code == 200

    # Any further transition must be refused.
    r = client.post(
        f"/api/v1/triage/observation/{seeded_observation}/transition",
        json={"status": "in_review", "notes": ""},
        headers={"X-CSRF-Token": _csrf(client)},
    )
    assert r.status_code == 409


def test_history_lists_all_transitions(
    client: TestClient, admin_user: User, seeded_observation: str
) -> None:
    _login(client, "tri-admin@example.com", "tri-admin-password-1")
    client.post(
        "/api/v1/triage",
        json={"observation_id": seeded_observation, "notes": ""},
        headers={"X-CSRF-Token": _csrf(client)},
    )
    client.post(
        f"/api/v1/triage/observation/{seeded_observation}/transition",
        json={"status": "in_review", "notes": "reviewing"},
        headers={"X-CSRF-Token": _csrf(client)},
    )
    client.post(
        f"/api/v1/triage/observation/{seeded_observation}/transition",
        json={"status": "reviewed", "notes": "done"},
        headers={"X-CSRF-Token": _csrf(client)},
    )

    r = client.get(f"/api/v1/triage/observation/{seeded_observation}")
    assert r.status_code == 200
    rows = r.json()
    assert len(rows) == 3
    statuses = [row["status"] for row in rows]
    assert statuses == ["pending", "in_review", "reviewed"]
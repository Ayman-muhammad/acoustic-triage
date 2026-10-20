"""Telemetry ingestion and history tests."""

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
        email="tel-admin@example.com",
        full_name="Admin",
        password_hash=hash_password("tel-admin-password-1"),
        role="admin",
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture()
def device(db_session: Session) -> tuple[Device, str]:
    api_key = generate_device_key()
    d = Device(
        device_id="tel-device-1",
        name="Test Device",
        api_key_hash=hash_refresh_token(api_key),
    )
    db_session.add(d)
    db_session.commit()
    db_session.refresh(d)
    return d, api_key


def _login_admin(client: TestClient) -> None:
    r = client.post(
        "/api/v1/auth/login",
        json={"email": "tel-admin@example.com", "password": "tel-admin-password-1"},
    )
    assert r.status_code == 200


def test_ingest_requires_device_key(client: TestClient, device: tuple[Device, str]) -> None:
    r = client.post(
        "/api/v1/telemetry",
        json={
            "observation_id": "o-1",
            "observed_at": "2026-01-01T00:00:00Z",
        },
    )
    assert r.status_code == 401


def test_ingest_creates_observation(
    client: TestClient, device: tuple[Device, str]
) -> None:
    _, api_key = device
    r = client.post(
        "/api/v1/telemetry",
        json={
            "observation_id": "o-1",
            "observed_at": "2026-01-01T00:00:00Z",
            "quality_state": "good",
            "score": 0.42,
            "score_semantic": "anomaly_score",
        },
        headers={"X-Device-Key": api_key},
    )
    assert r.status_code == 201
    body = r.json()
    assert body["device_observation_id"] == "o-1"
    assert body["score"] == 0.42
    assert body["score_semantic"] == "anomaly_score"


def test_ingest_is_idempotent_on_replay(
    client: TestClient, device: tuple[Device, str]
) -> None:
    _, api_key = device
    payload = {
        "observation_id": "o-dup",
        "observed_at": "2026-01-01T00:00:00Z",
    }
    first = client.post(
        "/api/v1/telemetry", json=payload, headers={"X-Device-Key": api_key}
    )
    assert first.status_code == 201
    second = client.post(
        "/api/v1/telemetry", json=payload, headers={"X-Device-Key": api_key}
    )
    assert second.status_code == 200
    assert second.json()["id"] == first.json()["id"]


def test_score_without_semantic_is_rejected_at_schema_layer(
    client: TestClient, device: tuple[Device, str]
) -> None:
    """The API rejects a score without a semantic with HTTP 422.

    The schema validator is the first line of defense. The DB CHECK
    constraint is the second. Both exist; this test exercises the API
    boundary, so it must see 422, not 500, not 201.
    """
    _, api_key = device
    r = client.post(
        "/api/v1/telemetry",
        json={
            "observation_id": "o-bad",
            "observed_at": "2026-01-01T00:00:00Z",
            "score": 0.5,
            "score_semantic": None,
        },
        headers={"X-Device-Key": api_key},
    )
    assert r.status_code == 422


def test_semantic_without_score_is_rejected_at_schema_layer(
    client: TestClient, device: tuple[Device, str]
) -> None:
    _, api_key = device
    r = client.post(
        "/api/v1/telemetry",
        json={
            "observation_id": "o-semantic-only",
            "observed_at": "2026-01-01T00:00:00Z",
            "score": None,
            "score_semantic": "anomaly_score",
        },
        headers={"X-Device-Key": api_key},
    )
    assert r.status_code == 422


def test_history_visible_to_authenticated_user(
    client: TestClient, admin_user: User, device: tuple[Device, str]
) -> None:
    _, api_key = device
    for i in range(3):
        client.post(
            "/api/v1/telemetry",
            json={
                "observation_id": f"o-{i}",
                "observed_at": f"2026-01-01T00:00:0{i}Z",
            },
            headers={"X-Device-Key": api_key},
        )

    _login_admin(client)
    r = client.get("/api/v1/observations")
    assert r.status_code == 200
    body = r.json()
    assert len(body["items"]) == 3
    # newest first
    assert body["items"][0]["device_observation_id"] == "o-2"


def test_history_requires_authentication(
    client: TestClient, device: tuple[Device, str]
) -> None:
    r = client.get("/api/v1/observations")
    assert r.status_code == 401


def test_observation_detail_includes_triage_status(
    client: TestClient, admin_user: User, device: tuple[Device, str]
) -> None:
    _, api_key = device
    create = client.post(
        "/api/v1/telemetry",
        json={
            "observation_id": "o-detail",
            "observed_at": "2026-01-01T00:00:00Z",
        },
        headers={"X-Device-Key": api_key},
    )
    obs_pk = create.json()["id"]

    _login_admin(client)
    r = client.get(f"/api/v1/observations/{obs_pk}")
    assert r.status_code == 200
    body = r.json()
    assert body["triage_status"] is None
    assert body["inference"] is None
"""API-level inference tests.

Every cookie-authenticated POST goes through the CSRF middleware. Tests
that log in and then call a state-changing endpoint must include the
X-CSRF-Token header, read from the cookie jar that the login response
set. The ``_csrf`` helper below does that in one place, so the intent is
explicit rather than scattered across the file.
"""

from __future__ import annotations

from collections.abc import Iterator

import pytest
from app.core.security import (
    generate_device_key,
    hash_password,
    hash_refresh_token,
)
from app.models.device import Device
from app.models.user import User
from app.services.auth import reset_login_limiter, reset_register_limiter
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session


@pytest.fixture(autouse=True)
def _reset_limiters() -> Iterator[None]:
    reset_login_limiter()
    reset_register_limiter()
    yield
    reset_login_limiter()
    reset_register_limiter()


@pytest.fixture()
def admin_user(db_session: Session) -> User:
    user = User(
        email="infer-admin@example.com",
        full_name="Admin",
        password_hash=hash_password("infer-admin-password-1"),
        role="admin",
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture()
def device_with_key(db_session: Session) -> tuple[Device, str]:
    key = generate_device_key()
    d = Device(
        device_id="infer-device-1",
        name="Inference Test Device",
        api_key_hash=hash_refresh_token(key),
    )
    db_session.add(d)
    db_session.commit()
    db_session.refresh(d)
    return d, key


def _login(client: TestClient) -> None:
    r = client.post(
        "/api/v1/auth/login",
        json={
            "email": "infer-admin@example.com",
            "password": "infer-admin-password-1",
        },
    )
    assert r.status_code == 200


def _csrf(client: TestClient) -> str:
    """Return the CSRF token from the client's cookie jar, or empty."""
    return client.cookies.get("csrf_token") or ""


def _seed_observation(
    client: TestClient,
    api_key: str,
    *,
    observation_id: str,
    feature_vector: dict | None = None,
) -> str:
    payload: dict = {
        "observation_id": observation_id,
        "observed_at": "2026-10-19T00:00:00Z",
    }
    if feature_vector is not None:
        payload["feature_vector"] = feature_vector
    r = client.post(
        "/api/v1/telemetry", json=payload, headers={"X-Device-Key": api_key}
    )
    assert r.status_code == 201
    return r.json()["id"]


def test_infer_requires_auth(client: TestClient) -> None:
    # No auth; the endpoint should reject before touching the DB.
    r = client.post("/api/v1/telemetry/some-id/infer")
    assert r.status_code == 401


def test_infer_returns_404_for_unknown_observation(
    client: TestClient, admin_user: User
) -> None:
    _login(client)
    r = client.post(
        "/api/v1/telemetry/does-not-exist/infer",
        headers={"X-CSRF-Token": _csrf(client)},
    )
    assert r.status_code == 404


def test_infer_rejects_observation_without_features(
    client: TestClient,
    admin_user: User,
    device_with_key: tuple[Device, str],
) -> None:
    _, key = device_with_key
    obs_pk = _seed_observation(client, key, observation_id="no-features")

    _login(client)
    r = client.post(
        f"/api/v1/telemetry/{obs_pk}/infer",
        headers={"X-CSRF-Token": _csrf(client)},
    )
    assert r.status_code == 422
    assert "feature_vector" in r.json()["error"]["message"].lower()


def test_infer_with_no_model_artifact_returns_unavailable(
    client: TestClient,
    admin_user: User,
    device_with_key: tuple[Device, str],
    tmp_path,
    monkeypatch,
) -> None:
    # Point the model artifact dir at an empty directory so build_default_model
    # falls back to NullModel.
    monkeypatch.setenv("MODEL_ARTIFACT_DIR", str(tmp_path))
    from app.core.config import get_settings

    get_settings.cache_clear()

    _, key = device_with_key
    obs_pk = _seed_observation(
        client,
        key,
        observation_id="has-features",
        feature_vector={"names": ["mfcc_0", "mfcc_1"], "values": [0.1, 0.2]},
    )

    _login(client)
    r = client.post(
        f"/api/v1/telemetry/{obs_pk}/infer",
        headers={"X-CSRF-Token": _csrf(client)},
    )
    assert r.status_code == 201
    body = r.json()
    assert body["status"] == "unavailable"
    assert body["score"] is None


def test_infer_is_idempotent(
    client: TestClient,
    admin_user: User,
    device_with_key: tuple[Device, str],
    tmp_path,
    monkeypatch,
) -> None:
    monkeypatch.setenv("MODEL_ARTIFACT_DIR", str(tmp_path))
    from app.core.config import get_settings

    get_settings.cache_clear()

    _, key = device_with_key
    obs_pk = _seed_observation(
        client,
        key,
        observation_id="idem",
        feature_vector={"names": ["a", "b"], "values": [1.0, 2.0]},
    )

    _login(client)
    csrf = _csrf(client)

    first = client.post(
        f"/api/v1/telemetry/{obs_pk}/infer",
        headers={"X-CSRF-Token": csrf},
    )
    assert first.status_code == 201
    second = client.post(
        f"/api/v1/telemetry/{obs_pk}/infer",
        headers={"X-CSRF-Token": csrf},
    )
    assert second.status_code == 200
    assert first.json()["observation_id"] == second.json()["observation_id"]
    assert first.json()["model_id"] == second.json()["model_id"]
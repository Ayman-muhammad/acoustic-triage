"""End-to-end test: real backend via TestClient, real simulator payload.

This file is the ONLY place in the edge simulator test suite that imports
the backend package. Everything else is a pure unit test that runs against
in-memory fakes. This separation keeps the unit suite fast and free of
backend dependencies.
"""

from __future__ import annotations

import contextlib
import os
import tempfile
from collections.abc import Iterator
from pathlib import Path

import pytest

# Configure the backend environment BEFORE importing it.
_fd, _db_path = tempfile.mkstemp(prefix="edge_e2e_", suffix=".sqlite3")
os.close(_fd)

os.environ.setdefault("APP_ENV", "testing")
os.environ.setdefault("SECRET_KEY", "x" * 48)
os.environ.setdefault("DATABASE_URL", f"sqlite:///{Path(_db_path).as_posix()}")
os.environ.setdefault("CORS_ORIGINS", "http://localhost:3000")
os.environ.setdefault("LOG_LEVEL", "WARNING")


@pytest.fixture(scope="module", autouse=True)
def _backend_schema() -> Iterator[None]:
    """Create the backend schema once for this module."""
    from app import models  # noqa: F401
    from app.core.config import get_settings
    from app.db.base import Base
    from app.db.session import get_engine, reset_engine_cache

    get_settings.cache_clear()
    reset_engine_cache()
    Base.metadata.create_all(bind=get_engine(), checkfirst=True)
    yield
    reset_engine_cache()
    get_settings.cache_clear()
    with contextlib.suppress(OSError):
        os.unlink(_db_path)


@pytest.fixture()
def client_with_backend() -> Iterator[tuple]:
    from app.core.security import hash_password
    from app.db.session import get_session_factory
    from app.main import app
    from app.models.user import User
    from fastapi.testclient import TestClient

    email = "edge-e2e-admin@example.com"
    password = "edge-e2e-password-1"

    session = get_session_factory()()
    try:
        existing = session.query(User).filter_by(email=email).first()
        if existing is None:
            session.add(
                User(
                    email=email,
                    full_name="Edge E2E Admin",
                    password_hash=hash_password(password),
                    role="admin",
                )
            )
            session.commit()
    finally:
        session.close()

    with TestClient(app) as c:
        yield c, email, password


@pytest.fixture()
def registered_device(client_with_backend):
    client, admin_email, admin_password = client_with_backend

    login = client.post(
        "/api/v1/auth/login",
        json={"email": admin_email, "password": admin_password},
    )
    assert login.status_code == 200
    csrf = client.cookies.get("csrf_token") or ""

    r = client.post(
        "/api/v1/devices",
        json={"name": "E2E Test"},
        headers={"X-CSRF-Token": csrf},
    )
    assert r.status_code == 201
    return r.json()["api_key"]


def test_simulator_observation_is_persisted(
    client_with_backend, registered_device
) -> None:
    client, _admin_email, _admin_password = client_with_backend

    from acoustic_edge.telemetry import build_observation

    obs = build_observation(device_id="e2e-device", sequence=0)
    r = client.post(
        "/api/v1/telemetry",
        json=obs.payload,
        headers={"X-Device-Key": registered_device},
    )
    assert r.status_code == 201
    stored = r.json()
    assert stored["device_observation_id"] == obs.observation_id
    assert stored["feature_vector"]["names"][0] == "mfcc_0"
    assert len(stored["feature_vector"]["values"]) == 13
"""Test configuration and shared fixtures.

Environment variables MUST be set before the application package is
imported, because ``get_settings`` is cached and ``app.main`` builds the
application at import time. Pytest imports this file before any test
module, so the assignments below run first.

Test isolation
--------------
Each test runs inside an outer database transaction that is rolled back at
teardown. See ``db_session`` below.

Rate limits
-----------
The pytest suite does NOT override rate-limit settings. The rate-limit
tests exercise the real production values, and any other test that uses
login or registration occasionally is written to tolerate the limit
(the fixtures reset the limiter where needed). If you find a test that
registers or logs in more than 3 times, either reset the limiter via the
service's ``reset_*_limiter`` helper or split the test.

Playwright is different: it drives the live backend, which has
production rate limits. To keep Playwright tests deterministic without
weakening the pytest suite, the operator starts the E2E backend with
raised limits (see docs/TESTING.md).
"""

from __future__ import annotations

import contextlib
import os
import tempfile
from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

# --- Must run before any `app.*` import --------------------------------
_fd, _db_path = tempfile.mkstemp(prefix="acoustic_triage_test_", suffix=".sqlite3")
os.close(_fd)

os.environ["APP_ENV"] = "testing"
os.environ["SECRET_KEY"] = "x" * 48
os.environ["DATABASE_URL"] = f"sqlite:///{Path(_db_path).as_posix()}"
os.environ["CORS_ORIGINS"] = "http://localhost:3000"
os.environ["LOG_LEVEL"] = "WARNING"
os.environ["DEBUG"] = "false"
# -----------------------------------------------------------------------

from app import models  # noqa: E402,F401  (side-effect: register models)
from app.core.config import get_settings  # noqa: E402
from app.db.base import Base  # noqa: E402
from app.db.session import get_db, get_engine, reset_engine_cache  # noqa: E402
from app.main import app  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def _session_lifecycle() -> Iterator[None]:
    get_settings.cache_clear()
    reset_engine_cache()
    Base.metadata.create_all(bind=get_engine(), checkfirst=True)
    yield
    reset_engine_cache()
    get_settings.cache_clear()
    with contextlib.suppress(OSError):
        os.unlink(_db_path)


@pytest.fixture()
def db_session() -> Iterator[Session]:
    engine = get_engine()
    connection = engine.connect()
    outer = connection.begin()
    session = Session(
        bind=connection,
        join_transaction_mode="create_savepoint",
        expire_on_commit=False,
    )
    try:
        yield session
    finally:
        session.close()
        with contextlib.suppress(Exception):
            outer.rollback()
        connection.close()


@pytest.fixture()
def client(db_session: Session) -> Iterator[TestClient]:
    def _override_get_db() -> Iterator[Session]:
        yield db_session

    app.dependency_overrides[get_db] = _override_get_db
    try:
        with TestClient(app) as c:
            yield c
    finally:
        app.dependency_overrides.pop(get_db, None)
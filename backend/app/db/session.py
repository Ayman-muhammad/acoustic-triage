"""Database engine and session lifecycle.

The engine and session factory are lazily created and cached so that tests
can swap ``DATABASE_URL`` before the first connection is opened. See
``reset_engine_cache`` for the test-side teardown helper.

SQLite notes
------------
SQLite is used for local development only. It is single-writer. When running
the backend against SQLite, Uvicorn MUST be started with ``--workers 1``;
otherwise concurrent writes fail with "database is locked". Production
deployments must use a database engine that supports concurrent writers.

Foreign keys
------------
SQLite does not enforce foreign keys by default. The ``connect`` event
listener below enables ``PRAGMA foreign_keys=ON`` on every new connection so
that ``ON DELETE CASCADE`` and ``ON DELETE SET NULL`` behave the same way on
SQLite as they do on PostgreSQL.

Transaction control and savepoints
----------------------------------
The Python ``sqlite3`` driver (pysqlite) does not actually begin a
transaction when SQLAlchemy issues ``BEGIN``. It begins one lazily on the
first ``INSERT``/``UPDATE``/``DELETE``. That behavior breaks SQLAlchemy's
``SAVEPOINT`` machinery, which is what the test suite relies on to isolate
each test inside a rolled-back transaction.

The standard workaround, recommended by SQLAlchemy, is:

1. Pass ``isolation_level=None`` in ``connect_args`` so pysqlite does not
   inject its own ``BEGIN`` before every DML statement.
2. Listen for the ``begin`` event and issue an explicit ``BEGIN`` ourselves.

With these two changes, ``SAVEPOINT``/``ROLLBACK TO SAVEPOINT`` behave as
they do on PostgreSQL, and the per-test isolation in ``tests/conftest.py``
works correctly.
"""

from __future__ import annotations

import contextlib
from collections.abc import Generator
from functools import lru_cache
from typing import Any

from sqlalchemy import create_engine, event
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings


def _engine_kwargs(database_url: str) -> dict[str, Any]:
    kwargs: dict[str, Any] = {
        "future": True,
        "pool_pre_ping": True,
    }
    if database_url.startswith("sqlite"):
        kwargs["connect_args"] = {
            # Required because TestClient drives the app from a different thread.
            "check_same_thread": False,
            # Disable pysqlite's implicit BEGIN so we can control transactions
            # explicitly (see module docstring, "Transaction control").
            "isolation_level": None,
        }
    return kwargs


@lru_cache(maxsize=1)
def get_engine() -> Engine:
    settings = get_settings()
    engine = create_engine(
        settings.database_url, **_engine_kwargs(settings.database_url)
    )

    if settings.database_url.startswith("sqlite"):

        @event.listens_for(engine, "connect")
        def _sqlite_on_connect(
            # SAFETY: DBAPI connection; SQLAlchemy ships no stable public type
            dbapi_connection: Any,
            # SAFETY: SQLAlchemy internal record object
            _connection_record: Any,
        ) -> None:
            cursor = dbapi_connection.cursor()
            try:
                cursor.execute("PRAGMA foreign_keys=ON")
            finally:
                cursor.close()

        @event.listens_for(engine, "begin")
        def _sqlite_on_begin(conn: Any) -> None:
            # Emit BEGIN explicitly because isolation_level=None disables
            # pysqlite's implicit transaction start. Without this, SQLAlchemy
            # thinks it is inside a transaction but SQLite does not, and
            # SAVEPOINT / ROLLBACK TO SAVEPOINT become no-ops.
            conn.exec_driver_sql("BEGIN")

    return engine


@lru_cache(maxsize=1)
def get_session_factory() -> sessionmaker[Session]:
    return sessionmaker(
        bind=get_engine(),
        autoflush=False,
        autocommit=False,
        expire_on_commit=False,
        class_=Session,
    )


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency that yields a database session.

    The session is always closed. If an exception propagates out of the route,
    the session is rolled back before being closed so that no half-finished
    transaction can influence the next request on the same connection.
    Commits are the caller's responsibility; the service layer owns
    transaction boundaries.
    """
    session = get_session_factory()()
    try:
        yield session
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()


def reset_engine_cache() -> None:
    """Dispose the engine and clear caches. For tests and startup resets."""
    with contextlib.suppress(Exception):
        get_engine().dispose()
    get_engine.cache_clear()
    get_session_factory.cache_clear()
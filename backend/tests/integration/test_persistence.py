"""Integration tests against a real SQLite database.

These tests verify that the ORM round-trips correctly, that constraints fire
when violated, and that cascades behave as documented.

Schema lifecycle
----------------
The schema is created once for the whole test session by ``conftest.py``.
These tests do NOT create tables themselves; they assume the shared
session-scoped fixture has already done so. If a test here sees
``no such table``, the conftest fixture is broken and the whole test suite
is broken, not just this file.

Transaction contract
--------------------
``Repository.add`` stages the object but does not flush. Callers that expect
a constraint violation MUST call ``session.flush()`` themselves inside a
``pytest.raises`` block, then ``session.rollback()`` to leave the session
usable for the next test. The ``_expect_integrity_error`` helper below makes
that pattern explicit and hard to get wrong.
"""

from __future__ import annotations

from collections.abc import Iterator
from contextlib import contextmanager
from datetime import UTC, datetime, timedelta

import pytest
from app.db.repositories.audit import AuditRepository
from app.db.repositories.devices import DeviceRepository
from app.db.repositories.observations import ObservationRepository
from app.db.repositories.triage import TriageRepository
from app.db.repositories.users import UserRepository
from app.models.audit_event import AuditEvent
from app.models.device import Device
from app.models.observation import Observation
from app.models.triage_record import TriageRecord
from app.models.user import User
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session


@pytest.fixture()
def session() -> Iterator[Session]:
    """Yield a session; commit on success, roll back on failure, always close."""
    from app.db.session import get_session_factory

    s = get_session_factory()()
    try:
        yield s
        if s.is_active:
            s.commit()
    except Exception:
        s.rollback()
        raise
    finally:
        s.close()


@contextmanager
def _expect_integrity_error(session: Session) -> Iterator[None]:
    """Assert that a flush raises IntegrityError, then recover the session.

    The recovery (``rollback``) is the point: it makes the session usable
    for the next test even after a failed flush, which is what prevents the
    PendingRollbackError cascade.
    """
    with pytest.raises(IntegrityError):
        session.flush()
    session.rollback()
    yield


def _now() -> datetime:
    return datetime.now(tz=UTC)


# ---------------------------------------------------------------------------
# Users
# ---------------------------------------------------------------------------
def test_user_round_trip(session: Session) -> None:
    repo = UserRepository(session)
    user = User(
        email="alice@example.com",
        full_name="Alice",
        password_hash="argon2-placeholder",
        role="nurse",
    )
    repo.add(user)
    session.commit()

    fetched = repo.by_email("alice@example.com")
    assert fetched is not None
    assert fetched.id == user.id
    assert fetched.role == "nurse"
    assert fetched.created_at.tzinfo is not None
    assert fetched.created_at.utcoffset() == timedelta(0)


def test_user_email_uniqueness(session: Session) -> None:
    repo = UserRepository(session)
    repo.add(
        User(
            email="dup@example.com",
            full_name="First",
            password_hash="x",
            role="viewer",
        )
    )
    session.commit()

    repo.add(
        User(
            email="dup@example.com",
            full_name="Second",
            password_hash="x",
            role="viewer",
        )
    )
    with _expect_integrity_error(session):
        pass


def test_user_role_check_constraint(session: Session) -> None:
    repo = UserRepository(session)
    repo.add(
        User(
            email="badrole@example.com",
            full_name="Bad",
            password_hash="x",
            role="wizard",
        )
    )
    with _expect_integrity_error(session):
        pass


# ---------------------------------------------------------------------------
# Devices
# ---------------------------------------------------------------------------
def test_device_round_trip_and_touch(session: Session) -> None:
    repo = DeviceRepository(session)
    device = Device(
        device_id="dev-001",
        name="Ward A",
        api_key_hash="hash",
    )
    repo.add(device)
    session.commit()

    repo.touch_last_seen(device, _now())
    session.commit()
    assert device.last_seen_at is not None
    assert device.last_seen_at.tzinfo is not None


# ---------------------------------------------------------------------------
# Observations
# ---------------------------------------------------------------------------
def test_observation_unique_per_device(session: Session) -> None:
    drepo = DeviceRepository(session)
    device = Device(device_id="dev-002", name="Ward B", api_key_hash="hash")
    drepo.add(device)
    session.commit()

    orepo = ObservationRepository(session)
    orepo.add(
        Observation(
            device_pk=device.id,
            device_observation_id="obs-1",
            observed_at=_now(),
        )
    )
    session.commit()

    orepo.add(
        Observation(
            device_pk=device.id,
            device_observation_id="obs-1",
            observed_at=_now(),
        )
    )
    with _expect_integrity_error(session):
        pass


def test_observation_score_requires_semantic(session: Session) -> None:
    drepo = DeviceRepository(session)
    device = Device(device_id="dev-003", name="Ward C", api_key_hash="hash")
    drepo.add(device)
    session.commit()

    orepo = ObservationRepository(session)
    orepo.add(
        Observation(
            device_pk=device.id,
            device_observation_id="obs-score",
            observed_at=_now(),
            score=0.75,
            score_semantic=None,
        )
    )
    with _expect_integrity_error(session):
        pass


def test_observation_with_score_and_semantic_succeeds(session: Session) -> None:
    drepo = DeviceRepository(session)
    device = Device(device_id="dev-004", name="Ward D", api_key_hash="hash")
    drepo.add(device)
    session.commit()

    orepo = ObservationRepository(session)
    obs = Observation(
        device_pk=device.id,
        device_observation_id="obs-good",
        observed_at=_now(),
        score=0.4,
        score_semantic="anomaly_score",
    )
    orepo.add(obs)
    session.commit()
    assert obs.score_semantic == "anomaly_score"


def test_observation_invalid_semantic_rejected(session: Session) -> None:
    drepo = DeviceRepository(session)
    device = Device(device_id="dev-005", name="Ward E", api_key_hash="hash")
    drepo.add(device)
    session.commit()

    orepo = ObservationRepository(session)
    orepo.add(
        Observation(
            device_pk=device.id,
            device_observation_id="obs-bad",
            observed_at=_now(),
            score=0.5,
            score_semantic="not_a_real_semantic",
        )
    )
    with _expect_integrity_error(session):
        pass


def test_cascade_observations_on_device_delete(session: Session) -> None:
    drepo = DeviceRepository(session)
    device = Device(device_id="dev-006", name="Ward F", api_key_hash="hash")
    drepo.add(device)
    session.commit()

    orepo = ObservationRepository(session)
    orepo.add(
        Observation(
            device_pk=device.id,
            device_observation_id="obs-cascade",
            observed_at=_now(),
        )
    )
    session.commit()

    session.delete(device)
    session.commit()
    assert orepo.by_device_observation(device.id, "obs-cascade") is None


# ---------------------------------------------------------------------------
# Triage
# ---------------------------------------------------------------------------
def test_triage_record_status_and_reviewer(session: Session) -> None:
    urepo = UserRepository(session)
    reviewer = User(
        email="reviewer@example.com",
        full_name="Reviewer",
        password_hash="x",
        role="nurse",
    )
    urepo.add(reviewer)

    drepo = DeviceRepository(session)
    device = Device(device_id="dev-007", name="Ward G", api_key_hash="hash")
    drepo.add(device)
    session.commit()

    orepo = ObservationRepository(session)
    obs = Observation(
        device_pk=device.id,
        device_observation_id="obs-triage",
        observed_at=_now(),
    )
    orepo.add(obs)
    session.commit()

    trepo = TriageRepository(session)
    record = TriageRecord(
        observation_id=obs.id,
        reviewer_id=reviewer.id,
        status="in_review",
        notes="Under review",
    )
    trepo.add(record)
    session.commit()

    assert trepo.list_by_status("in_review")[0].id == record.id
    assert trepo.list_for_observation(obs.id)[0].id == record.id


def test_triage_invalid_status_rejected(session: Session) -> None:
    drepo = DeviceRepository(session)
    device = Device(device_id="dev-008", name="Ward H", api_key_hash="hash")
    drepo.add(device)
    session.commit()

    orepo = ObservationRepository(session)
    obs = Observation(
        device_pk=device.id,
        device_observation_id="obs-badstatus",
        observed_at=_now(),
    )
    orepo.add(obs)
    session.commit()

    trepo = TriageRepository(session)
    trepo.add(
        TriageRecord(
            observation_id=obs.id,
            status="nonsense",
            notes="",
        )
    )
    with _expect_integrity_error(session):
        pass


# ---------------------------------------------------------------------------
# Audit
# ---------------------------------------------------------------------------
def test_audit_event_records_actor_and_action(session: Session) -> None:
    urepo = UserRepository(session)
    actor = User(
        email="auditor@example.com",
        full_name="Auditor",
        password_hash="x",
        role="admin",
    )
    urepo.add(actor)
    session.commit()

    arepo = AuditRepository(session)
    event = AuditEvent(
        actor_id=actor.id,
        action="user.login",
        target_type="user",
        target_id=actor.id,
        outcome="success",
        request_id="req-123",
    )
    arepo.add(event)
    session.commit()

    recent = arepo.list_recent(actor_id=actor.id)
    assert len(recent) == 1
    assert recent[0].action == "user.login"


def test_audit_list_filters_by_since(session: Session) -> None:
    arepo = AuditRepository(session)
    old = AuditEvent(action="old.event", outcome="success")
    new = AuditEvent(action="new.event", outcome="success")
    arepo.add(old)
    arepo.add(new)
    session.commit()

    # ``new.created_at`` is guaranteed aware because UTCDateTime always
    # reads back tz-aware UTC. Cutoff is therefore also aware and comparison
    # works without any special handling.
    assert new.created_at.tzinfo is not None
    cutoff = new.created_at - timedelta(seconds=1)
    recent = arepo.list_recent(since=cutoff)
    assert all(e.created_at >= cutoff for e in recent)
    assert any(e.action == "new.event" for e in recent)
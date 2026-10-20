"""Unit tests for model metadata.

These tests do not touch a database; they inspect the SQLAlchemy metadata
to verify that constraints and columns exist as documented.

Naming convention note
----------------------
``Base.metadata`` applies a naming convention that prefixes CHECK constraints
with the table name (``ck_<table>_<constraint_name>``). Tests here compare
against the fully-qualified name as SQLAlchemy will create it.
"""

from __future__ import annotations

from app import models  # noqa: F401  (model registration)
from app.db.base import Base
from sqlalchemy import CheckConstraint, Index


def _check_constraint_names(table_name: str) -> set[str]:
    table = Base.metadata.tables[table_name]
    return {
        c.name for c in table.constraints if isinstance(c, CheckConstraint)
    }


def _index_names(table_name: str) -> set[str]:
    table = Base.metadata.tables[table_name]
    return {i.name for i in table.indexes}


def test_all_expected_tables_are_registered() -> None:
    expected = {
        "users",
        "refresh_tokens",
        "devices",
        "observations",
        "inference_results",
        "triage_records",
        "audit_events",
    }
    assert expected.issubset(set(Base.metadata.tables))


def test_observations_has_unique_device_observation_constraint() -> None:
    table = Base.metadata.tables["observations"]
    unique_names = {
        c.name
        for c in table.constraints
        if c.__class__.__name__ == "UniqueConstraint"
    }
    # UniqueConstraint is named explicitly in __table_args__, so it is not
    # subject to the CHECK naming convention.
    assert "device_observation_unique" in unique_names


def test_observations_score_semantic_check_exists() -> None:
    names = _check_constraint_names("observations")
    assert "ck_observations_score_requires_semantic" in names
    assert "ck_observations_score_semantic_valid" in names


def test_users_role_check_exists() -> None:
    names = _check_constraint_names("users")
    assert "ck_users_role_valid" in names


def test_triage_status_check_exists() -> None:
    names = _check_constraint_names("triage_records")
    assert "ck_triage_records_status_valid" in names


def test_observations_has_device_observed_index() -> None:
    names = _index_names("observations")
    assert "ix_observations_device_observed" in names
    assert "ix_observations_quality_state" in names


def test_observations_quality_state_index_is_declared_once() -> None:
    """Guard against the duplicate-declaration bug that broke create_all.

    The column ``quality_state`` has ``index=True`` which generates
    ``ix_observations_quality_state``. If someone adds an explicit
    ``Index("ix_observations_quality_state", ...)`` to __table_args__,
    ``create_all`` fails on a subsequent run with
    ``index ix_observations_quality_state already exists``.

    This test asserts that the metadata carries exactly one Index object
    with that name for the observations table.
    """
    table = Base.metadata.tables["observations"]
    matching: list[Index] = [
        idx
        for idx in table.indexes
        if isinstance(idx, Index) and idx.name == "ix_observations_quality_state"
    ]
    assert len(matching) == 1, (
        f"expected exactly one index named ix_observations_quality_state, "
        f"found {len(matching)}"
    )


def test_time_columns_exist_per_table() -> None:
    """Each table names its time columns for what they actually mean.

    Do not assume every table has ``created_at``; ``observations`` uses
    ``observed_at`` and ``ingested_at``, and ``inference_results`` uses
    ``produced_at``.
    """
    expectations = {
        "users": {"created_at", "updated_at"},
        "refresh_tokens": {"created_at"},
        "devices": {"created_at", "updated_at"},
        "observations": {"observed_at", "ingested_at"},
        "inference_results": {"produced_at"},
        "triage_records": {"created_at", "updated_at"},
        "audit_events": {"created_at"},
    }
    for table_name, columns in expectations.items():
        table = Base.metadata.tables[table_name]
        missing = columns - set(table.columns.keys())
        assert not missing, f"{table_name} missing columns {missing}"


def test_refresh_tokens_has_user_expires_index() -> None:
    names = _index_names("refresh_tokens")
    assert "ix_refresh_tokens_user_expires" in names
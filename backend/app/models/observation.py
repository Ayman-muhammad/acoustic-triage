"""Acoustic observation model.

An observation is the atomic unit of telemetry: one capture, on one device,
at one moment. It may carry a feature vector (derived measurements) and, if
inference has been executed, a score with an explicit semantic.

The ``score_semantic`` column is non-null whenever ``score`` is present.
Storing a score without its meaning is forbidden by the API contract and by
a CHECK constraint on this table.

Index note
----------
``quality_state`` is declared with ``index=True`` on the column, which
creates ``ix_observations_quality_state``. It must NOT also be declared in
``__table_args__``: the naming convention would generate the same name
twice and ``create_all`` would fail on a subsequent run. The test
``test_observations_quality_state_index_is_declared_once`` guards against
its reintroduction.
"""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import (
    JSON,
    CheckConstraint,
    Float,
    ForeignKey,
    Index,
    String,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.db.types import UTCDateTime

if TYPE_CHECKING:
    from app.models.device import Device
    from app.models.inference_result import InferenceResult
    from app.models.triage_record import TriageRecord


def _uuid() -> str:
    return str(uuid.uuid4())


def _now() -> datetime:
    return datetime.now(tz=UTC)


class Observation(Base):
    __tablename__ = "observations"
    __table_args__ = (
        UniqueConstraint(
            "device_id", "observation_id", name="device_observation_unique"
        ),
        CheckConstraint(
            "score IS NULL OR score_semantic IS NOT NULL",
            name="score_requires_semantic",
        ),
        CheckConstraint(
            "score_semantic IS NULL OR score_semantic IN "
            "('anomaly_score', 'model_confidence', 'calibrated_probability', 'clinical_risk')",
            name="score_semantic_valid",
        ),
        Index("ix_observations_device_observed", "device_id", "observed_at"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)

    device_pk: Mapped[str] = mapped_column(
        "device_id",
        String(36),
        ForeignKey("devices.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    device_observation_id: Mapped[str] = mapped_column(
        "observation_id", String(128), nullable=False
    )

    observed_at: Mapped[datetime] = mapped_column(
        UTCDateTime, nullable=False, index=True
    )
    ingested_at: Mapped[datetime] = mapped_column(
        UTCDateTime, nullable=False, default=_now
    )

    quality_state: Mapped[str] = mapped_column(
        String(32), nullable=False, default="unknown", index=True
    )
    feature_vector: Mapped[dict[str, Any] | None] = mapped_column(
        JSON, nullable=True, default=None
    )

    model_id: Mapped[str | None] = mapped_column(String(128), nullable=True, default=None)
    model_version: Mapped[str | None] = mapped_column(String(64), nullable=True, default=None)
    score: Mapped[float | None] = mapped_column(Float, nullable=True, default=None)
    score_semantic: Mapped[str | None] = mapped_column(String(32), nullable=True, default=None)
    score_details: Mapped[dict[str, Any] | None] = mapped_column(
        JSON, nullable=True, default=None
    )

    device: Mapped[Device] = relationship(back_populates="observations")
    inference_result: Mapped[InferenceResult | None] = relationship(
        back_populates="observation",
        cascade="all, delete-orphan",
        uselist=False,
        lazy="selectin",
    )
    triage_records: Mapped[list[TriageRecord]] = relationship(
        back_populates="observation",
        cascade="all, delete-orphan",
        lazy="selectin",
    )

    def __repr__(self) -> str:
        return (
            f"<Observation id={self.id!r} device_pk={self.device_pk!r} "
            f"obs={self.device_observation_id!r}>"
        )
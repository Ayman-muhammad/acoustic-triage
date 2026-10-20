"""Observation and inference schemas."""

from __future__ import annotations

from datetime import datetime
from typing import Any, Literal

from pydantic import Field, model_validator

from app.schemas.common import ORMModel, StrictModel

ScoreSemanticLiteral = Literal[
    "anomaly_score",
    "model_confidence",
    "calibrated_probability",
    "clinical_risk",
]

QualityStateLiteral = Literal["unknown", "good", "degraded", "invalid"]


class ObservationBase(StrictModel):
    observation_id: str = Field(min_length=1, max_length=128)
    observed_at: datetime
    quality_state: QualityStateLiteral = "unknown"
    feature_vector: dict[str, Any] | None = None

    model_id: str | None = Field(default=None, max_length=128)
    model_version: str | None = Field(default=None, max_length=64)
    score: float | None = None
    score_semantic: ScoreSemanticLiteral | None = None
    score_details: dict[str, Any] | None = None

    @model_validator(mode="after")
    def _validate_score_semantic_coupling(self) -> ObservationBase:
        """Enforce the score ↔ semantic coupling at the API boundary.

        The database carries a CHECK constraint to catch any bypass, but the
        API must return a structured 422 error for a client mistake rather
        than a 500 from a database constraint failure.

        Rules:
        * If ``score`` is set, ``score_semantic`` must also be set.
        * If ``score_semantic`` is set, ``score`` must also be set. A
          semantic without a value is meaningless.
        """
        if self.score is not None and self.score_semantic is None:
            raise ValueError("score_semantic is required when score is provided")
        if self.score_semantic is not None and self.score is None:
            raise ValueError("score is required when score_semantic is provided")
        return self


class ObservationCreate(ObservationBase):
    """Ingestion payload from a device.

    The device identity is NOT part of this payload. It is derived from the
    authenticated device credential, never trusted from the body. This
    prevents one device from impersonating another by forging a payload.
    """


class ObservationRead(ORMModel):
    id: str
    device_pk: str
    device_observation_id: str
    observed_at: datetime
    ingested_at: datetime
    quality_state: QualityStateLiteral
    feature_vector: dict[str, Any] | None
    model_id: str | None
    model_version: str | None
    score: float | None
    score_semantic: ScoreSemanticLiteral | None
    score_details: dict[str, Any] | None


class InferenceResultRead(ORMModel):
    id: str
    observation_id: str
    model_id: str
    model_version: str
    output: dict[str, Any]
    produced_at: datetime


class ObservationDetail(ObservationRead):
    """Observation detail with optional inference result and triage status.

    ``triage_status`` is the status of the newest triage record for this
    observation, or ``None`` if no record exists yet.
    """

    inference: InferenceResultRead | None = None
    triage_status: str | None = None
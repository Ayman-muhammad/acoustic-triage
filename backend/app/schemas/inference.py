"""Inference request and response schemas."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import Field

from app.schemas.common import ORMModel, StrictModel


class InferenceRequest(StrictModel):
    """Request to run inference on a specific observation.

    The observation id is in the path, so it does not appear here. The
    caller does not supply the feature vector: it is taken from the stored
    observation. This prevents inference on arbitrary caller-supplied
    inputs, which is a research-integrity concern.
    """

    feature_names: list[str] | None = Field(
        default=None,
        description=(
            "Optional ordered feature names. If provided, they must match "
            "the names embedded in the stored observation's feature_vector. "
            "If omitted, names are taken from the observation. Reserved for "
            "future use by the edge simulator, which may prefer to pass "
            "features directly."
        ),
    )


class InferenceResponse(StrictModel):
    status: str
    observation_id: str
    model_id: str
    model_version: str
    score: float | None
    score_semantic: str | None
    details: dict[str, Any]
    produced_at: datetime


class StoredInferenceRead(ORMModel):
    id: str
    observation_id: str
    model_id: str
    model_version: str
    output: dict[str, Any]
    produced_at: datetime
"""Triage schemas."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import Field

from app.schemas.common import ORMModel, StrictModel

TriageStatusLiteral = Literal[
    "pending", "in_review", "reviewed", "escalated", "dismissed"
]


class TriageEnqueue(StrictModel):
    """Enqueue an observation for review.

    ``status`` is not accepted from the client; every enqueue starts as
    ``pending``. Transitions use a separate endpoint.
    """

    observation_id: str
    notes: str = Field(default="", max_length=4000)


class TriageTransition(StrictModel):
    status: TriageStatusLiteral
    notes: str = Field(default="", max_length=4000)


class TriageRead(ORMModel):
    id: str
    observation_id: str
    reviewer_id: str | None
    status: TriageStatusLiteral
    notes: str
    created_at: datetime
    updated_at: datetime
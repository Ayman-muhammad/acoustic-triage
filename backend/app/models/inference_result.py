"""Model inference result.

One-to-one with an observation. Kept separate so that the observation table
remains the durable record even if the model artifact is later replaced or
removed, and so that the full model output can be preserved verbatim for
audit without polluting the observation row.
"""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import JSON, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.db.types import UTCDateTime

if TYPE_CHECKING:
    from app.models.observation import Observation


def _uuid() -> str:
    return str(uuid.uuid4())


def _now() -> datetime:
    return datetime.now(tz=UTC)


class InferenceResult(Base):
    __tablename__ = "inference_results"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    observation_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("observations.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )
    model_id: Mapped[str] = mapped_column(String(128), nullable=False)
    model_version: Mapped[str] = mapped_column(String(64), nullable=False)
    output: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)

    produced_at: Mapped[datetime] = mapped_column(
        UTCDateTime, nullable=False, default=_now
    )

    observation: Mapped[Observation] = relationship(back_populates="inference_result")

    def __repr__(self) -> str:
        return (
            f"<InferenceResult obs={self.observation_id!r} "
            f"model={self.model_id!r}@{self.model_version!r}>"
        )
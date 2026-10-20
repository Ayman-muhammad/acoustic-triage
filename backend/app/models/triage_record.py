"""Triage workflow record.

Every status change creates a new row rather than mutating the previous one.
This is deliberate: the audit trail of who moved what, when, and with what
notes must not be silently rewritten by an update.
"""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, ForeignKey, Index, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.db.types import UTCDateTime

if TYPE_CHECKING:
    from app.models.observation import Observation
    from app.models.user import User


def _uuid() -> str:
    return str(uuid.uuid4())


def _now() -> datetime:
    return datetime.now(tz=UTC)


class TriageRecord(Base):
    __tablename__ = "triage_records"
    __table_args__ = (
        CheckConstraint(
            "status IN ('pending', 'in_review', 'reviewed', 'escalated', 'dismissed')",
            name="status_valid",
        ),
        Index("ix_triage_status_created", "status", "created_at"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    observation_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("observations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    reviewer_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        default=None,
        index=True,
    )
    status: Mapped[str] = mapped_column(
        String(32), nullable=False, default="pending", index=True
    )
    notes: Mapped[str] = mapped_column(Text, nullable=False, default="")

    created_at: Mapped[datetime] = mapped_column(
        UTCDateTime, nullable=False, default=_now
    )
    updated_at: Mapped[datetime] = mapped_column(
        UTCDateTime, nullable=False, default=_now, onupdate=_now
    )

    observation: Mapped[Observation] = relationship(back_populates="triage_records")
    reviewer: Mapped[User | None] = relationship(back_populates="triage_records")

    def __repr__(self) -> str:
        return (
            f"<TriageRecord id={self.id!r} obs={self.observation_id!r} "
            f"status={self.status!r}>"
        )
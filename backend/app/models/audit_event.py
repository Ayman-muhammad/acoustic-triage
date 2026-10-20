"""Immutable audit event.

Every consequential action records one row here. The actor is either a user,
a device, or neither for system events. Nothing in this table is ever updated
or deleted by the application.
"""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import JSON, ForeignKey, Index, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.db.types import UTCDateTime

if TYPE_CHECKING:
    from app.models.device import Device
    from app.models.user import User


def _uuid() -> str:
    return str(uuid.uuid4())


def _now() -> datetime:
    return datetime.now(tz=UTC)


class AuditEvent(Base):
    __tablename__ = "audit_events"
    __table_args__ = (
        Index("ix_audit_actor_created", "actor_id", "created_at"),
        Index("ix_audit_action_created", "action", "created_at"),
        Index("ix_audit_created", "created_at"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)

    actor_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        default=None,
    )
    actor_device_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("devices.id", ondelete="SET NULL"),
        nullable=True,
        default=None,
    )

    action: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    target_type: Mapped[str | None] = mapped_column(String(64), nullable=True, default=None)
    target_id: Mapped[str | None] = mapped_column(String(128), nullable=True, default=None)
    outcome: Mapped[str] = mapped_column(String(32), nullable=False, default="success")
    request_id: Mapped[str | None] = mapped_column(String(128), nullable=True, default=None)

    metadata_json: Mapped[dict[str, Any] | None] = mapped_column(
        "metadata", JSON, nullable=True, default=None
    )

    created_at: Mapped[datetime] = mapped_column(
        UTCDateTime, nullable=False, default=_now, index=True
    )

    actor: Mapped[User | None] = relationship(
        back_populates="audit_events",
        foreign_keys=[actor_id],
    )
    actor_device: Mapped[Device | None] = relationship(
        back_populates="audit_events",
        foreign_keys=[actor_device_id],
    )

    def __repr__(self) -> str:
        return (
            f"<AuditEvent id={self.id!r} action={self.action!r} "
            f"outcome={self.outcome!r}>"
        )
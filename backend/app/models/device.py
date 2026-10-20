"""Edge device model.

A device is a distinct identity from a user. It authenticates with its own
API key, which is hashed at rest. The relationship to observations is 1:N.
"""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.db.types import UTCDateTime

if TYPE_CHECKING:
    from app.models.audit_event import AuditEvent
    from app.models.observation import Observation


def _uuid() -> str:
    return str(uuid.uuid4())


def _now() -> datetime:
    return datetime.now(tz=UTC)


class Device(Base):
    __tablename__ = "devices"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    device_id: Mapped[str] = mapped_column(
        String(64), unique=True, nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False, default="")
    api_key_hash: Mapped[str] = mapped_column(String(255), nullable=False)

    firmware_version: Mapped[str | None] = mapped_column(
        String(64), nullable=True, default=None
    )
    last_seen_at: Mapped[datetime | None] = mapped_column(
        UTCDateTime, nullable=True, default=None
    )
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    created_at: Mapped[datetime] = mapped_column(
        UTCDateTime, nullable=False, default=_now
    )
    updated_at: Mapped[datetime] = mapped_column(
        UTCDateTime, nullable=False, default=_now, onupdate=_now
    )

    observations: Mapped[list[Observation]] = relationship(
        back_populates="device",
        cascade="all, delete-orphan",
        lazy="selectin",
    )
    audit_events: Mapped[list[AuditEvent]] = relationship(
        back_populates="actor_device",
        foreign_keys="AuditEvent.actor_device_id",
        lazy="selectin",
    )

    def __repr__(self) -> str:
        return f"<Device id={self.id!r} device_id={self.device_id!r} active={self.is_active!r}>"
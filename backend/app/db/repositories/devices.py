"""Device repository."""

from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import select

from app.db.repositories.base import Repository
from app.models.device import Device


class DeviceRepository(Repository[Device]):
    model = Device

    def by_device_id(self, device_id: str) -> Device | None:
        stmt = select(Device).where(Device.device_id == device_id)
        return self.session.scalar(stmt)

    def by_api_key_hash(self, api_key_hash: str) -> Device | None:
        stmt = select(Device).where(Device.api_key_hash == api_key_hash)
        return self.session.scalar(stmt)

    def list_active(self, *, offset: int = 0, limit: int = 100) -> list[Device]:
        stmt = (
            select(Device)
            .where(Device.is_active.is_(True))
            .order_by(Device.created_at.desc())
            .offset(offset)
            .limit(limit)
        )
        return list(self.session.scalars(stmt))

    def list_all(self, *, offset: int = 0, limit: int = 100) -> list[Device]:
        stmt = (
            select(Device)
            .order_by(Device.created_at.desc())
            .offset(offset)
            .limit(limit)
        )
        return list(self.session.scalars(stmt))

    def touch_last_seen(self, device: Device, when: datetime | None = None) -> Device:
        """Update ``last_seen_at``. Does NOT flush."""
        device.last_seen_at = when or datetime.now(tz=UTC)
        return device
"""Device service.

Owns the lifecycle of edge devices. Every mutation writes an audit event.
The API key is generated here, hashed here, and returned to the caller
exactly once; the plaintext never touches the database.
"""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.core.constants import AuditAction
from app.core.errors import ConflictError, NotFoundError
from app.core.logging import request_id_ctx
from app.core.security import generate_device_key, hash_refresh_token
from app.db.repositories.audit import AuditRepository
from app.db.repositories.devices import DeviceRepository
from app.models.audit_event import AuditEvent
from app.models.device import Device


class DeviceService:
    def __init__(self, session: Session) -> None:
        self.session = session
        self.devices = DeviceRepository(session)
        self.audit = AuditRepository(session)

    def register(
        self,
        *,
        name: str,
        firmware_version: str | None,
        actor_id: str,
    ) -> tuple[Device, str]:
        """Create a new device; return it and its one-time plaintext key."""
        # A friendly, human-visible id. We use UUIDv4 so that there is no
        # guessable structure and no collision risk under normal load.
        import uuid

        device_id = str(uuid.uuid4())
        api_key = generate_device_key()
        api_key_hash = hash_refresh_token(api_key)

        device = Device(
            device_id=device_id,
            name=name,
            api_key_hash=api_key_hash,
            firmware_version=firmware_version,
        )
        self.devices.add(device)
        self.session.flush()

        self._audit(
            AuditAction.DEVICE_REGISTERED,
            actor_id=actor_id,
            target_id=device.id,
            metadata={"device_id": device_id},
        )
        self.session.commit()
        return device, api_key

    def list(
        self,
        *,
        include_inactive: bool = False,
        offset: int = 0,
        limit: int = 100,
    ) -> list[Device]:
        if include_inactive:
            return self.devices.list_all(offset=offset, limit=limit)
        return self.devices.list_active(offset=offset, limit=limit)

    def count(self, *, include_inactive: bool = False) -> int:
        if include_inactive:
            return self.devices.count()
        # For active count, we use list_active's filter semantics.
        # This is a small N for our scale; a future optimisation would
        # add a `.filter()`-aware count method to the repository.
        return len(self.devices.list_active(offset=0, limit=10_000))

    def get(self, device_pk: str) -> Device:
        device = self.devices.get(device_pk)
        if device is None:
            raise NotFoundError("Device not found")
        return device

    def update(
        self,
        *,
        device_pk: str,
        name: str | None,
        firmware_version: str | None,
        actor_id: str,
    ) -> Device:
        device = self.get(device_pk)
        if name is not None:
            device.name = name
        if firmware_version is not None:
            device.firmware_version = firmware_version
        self.session.flush()

        self._audit(
            AuditAction.DEVICE_UPDATED,
            actor_id=actor_id,
            target_id=device.id,
            metadata={"name": name, "firmware_version": firmware_version},
        )
        self.session.commit()
        return device

    def revoke(self, *, device_pk: str, actor_id: str) -> Device:
        device = self.get(device_pk)
        if not device.is_active:
            raise ConflictError("Device is already revoked")
        device.is_active = False
        self.session.flush()

        self._audit(
            AuditAction.DEVICE_REVOKED,
            actor_id=actor_id,
            target_id=device.id,
        )
        self.session.commit()
        return device

    def _audit(
        self,
        action: AuditAction,
        *,
        actor_id: str | None = None,
        target_id: str | None = None,
        metadata: dict | None = None,
    ) -> None:
        self.session.add(
            AuditEvent(
                actor_id=actor_id,
                action=action.value,
                outcome="success",
                target_type="device",
                target_id=target_id,
                request_id=request_id_ctx.get(),
                metadata_json=metadata,
            )
        )
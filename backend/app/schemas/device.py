"""Device schemas."""

from __future__ import annotations

from datetime import datetime

from pydantic import Field

from app.schemas.common import ORMModel, StrictModel


class DeviceBase(StrictModel):
    name: str = Field(default="", max_length=255)
    firmware_version: str | None = Field(default=None, max_length=64)


class DeviceCreate(DeviceBase):
    """Request to register a device.

    ``device_id`` is server-generated (UUIDv4) and returned in the response;
    clients do not supply it. This removes the temptation to use a
    human-chosen string that could collide or leak meaning.
    """


class DeviceUpdate(StrictModel):
    name: str | None = Field(default=None, max_length=255)
    firmware_version: str | None = Field(default=None, max_length=64)


class DeviceRead(ORMModel):
    id: str
    device_id: str
    name: str
    firmware_version: str | None
    last_seen_at: datetime | None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class DeviceCreated(DeviceRead):
    """Returned exactly once on registration.

    The ``api_key`` field is never returned on any subsequent read. If the
    admin loses it, the correct action is to revoke the device and register
    a new one. This is a deliberate design choice: making the key
    recoverable would require storing it in a form that also leaks it.
    """

    api_key: str
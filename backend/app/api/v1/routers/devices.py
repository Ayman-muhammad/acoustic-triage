"""Device management endpoints.

Registration and revocation are admin-only. Listing is visible to admin
and nurse so that a reviewer can see which device produced an observation.
"""

from __future__ import annotations

from typing import Annotated, Any

from fastapi import APIRouter, Depends, status

from app.api.dependencies import DbDep, RequireAdmin, require_role
from app.core.constants import Role
from app.models.user import User
from app.schemas.common import Page, PageMeta
from app.schemas.device import DeviceCreate, DeviceCreated, DeviceRead, DeviceUpdate
from app.services.devices import DeviceService

router = APIRouter(prefix="/devices", tags=["devices"])


@router.post(
    "",
    response_model=DeviceCreated,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new device (admin only)",
)
def register_device(
    payload: DeviceCreate,
    db: DbDep,
    actor: RequireAdmin,
) -> Any:
    service = DeviceService(db)
    device, api_key = service.register(
        name=payload.name,
        firmware_version=payload.firmware_version,
        actor_id=actor.id,
    )
    return DeviceCreated(
        id=device.id,
        device_id=device.device_id,
        name=device.name,
        firmware_version=device.firmware_version,
        last_seen_at=device.last_seen_at,
        is_active=device.is_active,
        created_at=device.created_at,
        updated_at=device.updated_at,
        api_key=api_key,
    )


@router.get(
    "",
    response_model=Page[DeviceRead],
    summary="List devices (admin or nurse)",
)
def list_devices(
    db: DbDep,
    viewer: Annotated[User, Depends(require_role(Role.ADMIN, Role.NURSE))],
    include_inactive: bool = False,
    offset: int = 0,
    limit: int = 100,
) -> Any:
    service = DeviceService(db)
    items = service.list(
        include_inactive=include_inactive, offset=offset, limit=limit
    )
    total = service.count(include_inactive=include_inactive)
    return Page[DeviceRead](
        items=[DeviceRead.model_validate(d) for d in items],
        meta=PageMeta(offset=offset, limit=limit, total=total),
    )


@router.get(
    "/{device_pk}",
    response_model=DeviceRead,
    summary="Device detail (admin or nurse)",
)
def get_device(
    device_pk: str,
    db: DbDep,
    viewer: Annotated[User, Depends(require_role(Role.ADMIN, Role.NURSE))],
) -> Any:
    return DeviceService(db).get(device_pk)


@router.patch(
    "/{device_pk}",
    response_model=DeviceRead,
    summary="Update device (admin only)",
)
def update_device(
    device_pk: str,
    payload: DeviceUpdate,
    db: DbDep,
    actor: RequireAdmin,
) -> Any:
    return DeviceService(db).update(
        device_pk=device_pk,
        name=payload.name,
        firmware_version=payload.firmware_version,
        actor_id=actor.id,
    )


@router.post(
    "/{device_pk}/revoke",
    response_model=DeviceRead,
    summary="Revoke a device (admin only)",
)
def revoke_device(
    device_pk: str,
    db: DbDep,
    actor: RequireAdmin,
) -> Any:
    return DeviceService(db).revoke(device_pk=device_pk, actor_id=actor.id)
"""Reusable FastAPI dependencies.

This module is where the two authentication domains (human users and edge
devices) meet. Keeping both here makes the authorization story easy to
audit: any route that needs a role or a device injects it from this file.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from typing import Annotated

from fastapi import Cookie, Depends, Header, Request
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.constants import ACCESS_COOKIE, DEVICE_KEY_HEADER, Role
from app.core.errors import ForbiddenError, UnauthorizedError
from app.core.security import decode_access_token
from app.db.session import get_db
from app.models.device import Device
from app.models.user import User

SettingsDep = Annotated[Settings, Depends(get_settings)]
DbDep = Annotated[Session, Depends(get_db)]


# ---------------------------------------------------------------------------
# Human authentication
# ---------------------------------------------------------------------------
def get_current_user(
    db: DbDep,
    access_token: Annotated[str | None, Cookie(alias=ACCESS_COOKIE)] = None,
    authorization: Annotated[str | None, Header()] = None,
) -> User:
    token: str | None = access_token
    if token is None and authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()

    if not token:
        raise UnauthorizedError("Not authenticated")

    payload = decode_access_token(token)
    user_id = payload.get("sub")
    if not isinstance(user_id, str):
        raise UnauthorizedError("Malformed token subject")

    user = db.get(User, user_id)
    if user is None or not user.is_active:
        raise UnauthorizedError("Not authenticated")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def require_role(*allowed: Role) -> Callable[[User], User]:
    allowed_values = {r.value for r in allowed}

    def _checker(user: CurrentUser) -> User:
        if user.role not in allowed_values:
            raise ForbiddenError("Insufficient permissions")
        return user

    return _checker


RequireAdmin = Annotated[User, Depends(require_role(Role.ADMIN))]
RequireAdminOrNurse = Annotated[User, Depends(require_role(Role.ADMIN, Role.NURSE))]


# ---------------------------------------------------------------------------
# Device authentication
# ---------------------------------------------------------------------------
def get_current_device(
    db: DbDep,
    device_key: Annotated[str | None, Header(alias=DEVICE_KEY_HEADER)] = None,
) -> Device:
    from app.core.security import constant_time_equals, hash_refresh_token
    from app.db.repositories.devices import DeviceRepository

    if not device_key:
        raise UnauthorizedError("Missing device key")

    key_hash = hash_refresh_token(device_key)
    repo = DeviceRepository(db)
    device = repo.by_api_key_hash(key_hash)
    if device is None or not device.is_active:
        raise UnauthorizedError("Invalid device key")

    if not constant_time_equals(key_hash, device.api_key_hash):
        raise UnauthorizedError("Invalid device key")

    return device


CurrentDevice = Annotated[Device, Depends(get_current_device)]


# ---------------------------------------------------------------------------
# Dual authentication (either a device or a user with a role)
# ---------------------------------------------------------------------------
@dataclass(frozen=True)
class DeviceOrUser:
    user: User | None
    device: Device | None

    def require_one(self) -> None:
        if self.user is None and self.device is None:
            raise UnauthorizedError("Not authenticated")


def get_current_device_or_user(
    db: DbDep,
    device_key: Annotated[str | None, Header(alias=DEVICE_KEY_HEADER)] = None,
    access_token: Annotated[str | None, Cookie(alias=ACCESS_COOKIE)] = None,
    authorization: Annotated[str | None, Header()] = None,
) -> DeviceOrUser:
    """Return a DeviceOrUser.

    Priority: device key first (cheapest lookup), then bearer, then cookie.
    If a device key is present but invalid, reject. This avoids ambiguous
    "device key was wrong but cookie was valid" fallbacks, which would make
    auditing confusing.
    """
    if device_key:
        try:
            device = get_current_device(db, device_key=device_key)
            return DeviceOrUser(user=None, device=device)
        except UnauthorizedError:
            raise

    token: str | None = access_token
    if token is None and authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()

    if token:
        user = get_current_user(db, access_token=token, authorization=None)
        return DeviceOrUser(user=user, device=None)

    raise UnauthorizedError("Not authenticated")


CurrentDeviceOrUser = Annotated[DeviceOrUser, Depends(get_current_device_or_user)]


# ---------------------------------------------------------------------------
# Utilities
# ---------------------------------------------------------------------------
def get_client_ip(request: Request) -> str | None:
    xff = request.headers.get("x-forwarded-for")
    if xff:
        return xff.split(",")[0].strip()
    if request.client:
        return request.client.host
    return None
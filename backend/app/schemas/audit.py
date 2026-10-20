"""Audit schemas."""

from __future__ import annotations

from datetime import datetime
from typing import Any, Literal

from app.schemas.common import ORMModel

AuditOutcomeLiteral = Literal["success", "failure", "denied"]


class AuditRead(ORMModel):
    id: str
    actor_id: str | None
    actor_device_id: str | None
    action: str
    target_type: str | None
    target_id: str | None
    outcome: AuditOutcomeLiteral
    request_id: str | None
    metadata_json: dict[str, Any] | None
    created_at: datetime
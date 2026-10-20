"""Audit-log endpoint.

Read-only. The role gate plus the service-level scope together ensure that
an admin sees everything, a nurse sees only their own events, and a viewer
sees nothing.
"""

from __future__ import annotations

from datetime import datetime
from typing import Any

from fastapi import APIRouter

from app.api.dependencies import CurrentUser, DbDep
from app.schemas.audit import AuditRead
from app.schemas.common import Page, PageMeta
from app.services.audit import AuditService

router = APIRouter(prefix="/audit", tags=["audit"])


@router.get(
    "",
    response_model=Page[AuditRead],
    summary="List audit events (role-scoped)",
)
def list_audit(
    db: DbDep,
    viewer: CurrentUser,
    action: str | None = None,
    since: datetime | None = None,
    offset: int = 0,
    limit: int = 100,
) -> Any:
    service = AuditService(db)
    items = service.list_for(
        viewer=viewer,
        action=action,
        since=since,
        offset=offset,
        limit=limit,
    )
    return Page[AuditRead](
        items=[AuditRead.model_validate(e) for e in items],
        meta=PageMeta(offset=offset, limit=limit, total=len(items)),
    )
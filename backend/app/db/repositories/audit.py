"""Audit repository.

Audit events are append-only. This repository intentionally exposes no
update or delete methods.
"""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import select

from app.db.repositories.base import Repository
from app.models.audit_event import AuditEvent


class AuditRepository(Repository[AuditEvent]):
    model = AuditEvent

    def list_recent(
        self,
        *,
        actor_id: str | None = None,
        action: str | None = None,
        since: datetime | None = None,
        offset: int = 0,
        limit: int = 100,
    ) -> list[AuditEvent]:
        stmt = select(AuditEvent)
        if actor_id is not None:
            stmt = stmt.where(AuditEvent.actor_id == actor_id)
        if action is not None:
            stmt = stmt.where(AuditEvent.action == action)
        if since is not None:
            stmt = stmt.where(AuditEvent.created_at >= since)
        stmt = (
            stmt.order_by(AuditEvent.created_at.desc())
            .offset(offset)
            .limit(limit)
        )
        return list(self.session.scalars(stmt))
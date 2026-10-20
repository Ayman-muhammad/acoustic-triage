"""Audit service.

Read-side only. The write side is embedded in each service that produces
audit events, so that the audit row is inserted in the same transaction as
the action it records. If the action rolls back, the audit row rolls back
with it; if the action commits, the audit row is guaranteed present.
"""

from __future__ import annotations

from datetime import datetime

from sqlalchemy.orm import Session

from app.core.constants import Role
from app.db.repositories.audit import AuditRepository
from app.models.audit_event import AuditEvent
from app.models.user import User


class AuditService:
    def __init__(self, session: Session) -> None:
        self.session = session
        self.audit = AuditRepository(session)

    def list_for(
        self,
        *,
        viewer: User,
        action: str | None = None,
        since: datetime | None = None,
        offset: int = 0,
        limit: int = 100,
    ) -> list[AuditEvent]:
        """Role-scoped listing.

        * ``admin`` sees all events.
        * ``nurse`` sees only events whose actor is themselves.
        * ``viewer`` sees nothing.

        The route layer enforces the role gate; this method enforces the
        scope. Both are necessary: the route gate stops anonymous access,
        the scope gate stops privilege creep if a role is misused.
        """
        if viewer.role == Role.ADMIN.value:
            return self.audit.list_recent(
                action=action, since=since, offset=offset, limit=limit
            )
        if viewer.role == Role.NURSE.value:
            return self.audit.list_recent(
                actor_id=viewer.id, action=action, since=since, offset=offset, limit=limit
            )
        # viewer: no events
        return []
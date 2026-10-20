"""Triage service.

Transitions are append-only: each call inserts a new ``TriageRecord`` row.
The latest row for an observation is the current status. This makes the
audit trail exact — no transition can be silently overwritten by an update.

Design: "current state" is a derived value
------------------------------------------
Because transitions are append-only, the client cannot address a "current"
triage record by id and expect the state machine to hold: the id of the
previous state remains valid forever, but the state it points to is stale.

The transition endpoint therefore takes an **observation id**, not a triage
record id. The service resolves the newest record for that observation,
validates the transition against its status, and appends the new row. This
keeps the client from having to track ids through the workflow.
"""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.core.constants import AuditAction, TriageStatus
from app.core.errors import ConflictError, NotFoundError
from app.core.logging import request_id_ctx
from app.db.repositories.audit import AuditRepository
from app.db.repositories.observations import ObservationRepository
from app.db.repositories.triage import TriageRepository
from app.models.audit_event import AuditEvent
from app.models.observation import Observation
from app.models.triage_record import TriageRecord

# Transition rules: from -> set of allowed next statuses.
_ALLOWED_TRANSITIONS: dict[str, set[str]] = {
    TriageStatus.PENDING.value: {
        TriageStatus.IN_REVIEW.value,
        TriageStatus.REVIEWED.value,
        TriageStatus.ESCALATED.value,
        TriageStatus.DISMISSED.value,
    },
    TriageStatus.IN_REVIEW.value: {
        TriageStatus.REVIEWED.value,
        TriageStatus.ESCALATED.value,
        TriageStatus.DISMISSED.value,
    },
    TriageStatus.REVIEWED.value: set(),
    TriageStatus.ESCALATED.value: set(),
    TriageStatus.DISMISSED.value: set(),
}


class TriageService:
    def __init__(self, session: Session) -> None:
        self.session = session
        self.triage = TriageRepository(session)
        self.observations = ObservationRepository(session)
        self.audit = AuditRepository(session)

    def enqueue(
        self,
        *,
        observation_pk: str,
        notes: str,
        actor_id: str,
    ) -> TriageRecord:
        obs = self.observations.get(observation_pk)
        if obs is None:
            raise NotFoundError("Observation not found")

        record = TriageRecord(
            observation_id=obs.id,
            reviewer_id=actor_id,
            status=TriageStatus.PENDING.value,
            notes=notes,
        )
        self.triage.add(record)
        self.session.flush()

        self._audit(
            AuditAction.TRIAGE_ENQUEUED,
            actor_id=actor_id,
            target_id=record.id,
            metadata={"observation_id": obs.id},
        )
        self.session.commit()
        return record

    def transition(
        self,
        *,
        observation_pk: str,
        new_status: str,
        notes: str,
        actor_id: str,
    ) -> TriageRecord:
        """Append a new triage record for the given observation.

        The current state is derived from the newest row for the observation.
        A transition is refused (409) if the newest row is in a terminal
        state or if the requested transition is not permitted.
        """
        obs = self.observations.get(observation_pk)
        if obs is None:
            raise NotFoundError("Observation not found")

        current = self._latest_for_observation(obs.id)
        if current is None:
            raise ConflictError(
                "Observation has no triage record; enqueue it first"
            )

        allowed = _ALLOWED_TRANSITIONS.get(current.status, set())
        if new_status not in allowed:
            raise ConflictError(
                f"Cannot transition from {current.status!r} to {new_status!r}"
            )

        record = TriageRecord(
            observation_id=obs.id,
            reviewer_id=actor_id,
            status=new_status,
            notes=notes,
        )
        self.triage.add(record)
        self.session.flush()

        self._audit(
            AuditAction.TRIAGE_TRANSITIONED,
            actor_id=actor_id,
            target_id=record.id,
            metadata={"from": current.status, "to": new_status},
        )
        self.session.commit()
        return record

    def list_by_status(
        self, *, status: str | None, offset: int = 0, limit: int = 100
    ) -> list[TriageRecord]:
        if status is None:
            return self.triage.list(offset=offset, limit=limit)
        return self.triage.list_by_status(status, offset=offset, limit=limit)

    def get(self, triage_pk: str) -> TriageRecord:
        record = self.triage.get(triage_pk)
        if record is None:
            raise NotFoundError("Triage record not found")
        return record

    def history_for_observation(self, observation_pk: str) -> list[TriageRecord]:
        obs: Observation | None = self.observations.get(observation_pk)
        if obs is None:
            raise NotFoundError("Observation not found")
        return self.triage.list_for_observation(obs.id)

    # ------------------------------------------------------------------
    # Internals
    # ------------------------------------------------------------------
    def _latest_for_observation(self, observation_id: str) -> TriageRecord | None:
        """Return the newest triage record for an observation, or None."""
        rows = self.triage.list_for_observation(observation_id)
        return rows[-1] if rows else None

    def _audit(
        self,
        action: AuditAction,
        *,
        actor_id: str,
        target_id: str,
        metadata: dict | None = None,
    ) -> None:
        self.session.add(
            AuditEvent(
                actor_id=actor_id,
                action=action.value,
                outcome="success",
                target_type="triage",
                target_id=target_id,
                request_id=request_id_ctx.get(),
                metadata_json=metadata,
            )
        )
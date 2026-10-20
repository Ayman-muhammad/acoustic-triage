"""Telemetry service.

Owns observation ingestion (idempotent by contract), history (cursor-
paginated), and detail. The ingestion path is deliberately the only code in
the backend that accepts device-provided payloads, which keeps the trust
boundary narrow.
"""

from __future__ import annotations

import base64
import binascii
import json
from dataclasses import dataclass
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.constants import AuditAction
from app.core.errors import BadRequestError, NotFoundError
from app.core.logging import request_id_ctx
from app.db.repositories.audit import AuditRepository
from app.db.repositories.devices import DeviceRepository
from app.db.repositories.observations import ObservationRepository
from app.models.audit_event import AuditEvent
from app.models.device import Device
from app.models.inference_result import InferenceResult
from app.models.observation import Observation
from app.models.triage_record import TriageRecord
from app.schemas.observation import ObservationCreate


@dataclass(frozen=True)
class IngestOutcome:
    observation: Observation
    created: bool


class TelemetryService:
    def __init__(self, session: Session) -> None:
        self.session = session
        self.devices = DeviceRepository(session)
        self.observations = ObservationRepository(session)
        self.audit = AuditRepository(session)

    # ------------------------------------------------------------------
    # Ingestion
    # ------------------------------------------------------------------
    def ingest(
        self, *, device: Device, payload: ObservationCreate
    ) -> IngestOutcome:
        """Insert an observation or return the existing one.

        Returns ``(observation, created)``. ``created`` is False when the
        ``(device_pk, device_observation_id)`` pair already exists. The
        caller translates ``created=False`` into HTTP 200 instead of 201,
        but the payload shape is identical so devices can treat both as
        success.
        """
        existing = self.observations.by_device_observation(
            device.id, payload.observation_id
        )
        if existing is not None:
            self._record_audit(
                AuditAction.TELEMETRY_DUPLICATE,
                device=device,
                target_id=existing.id,
                metadata={"observation_id": payload.observation_id},
            )
            self.session.commit()
            return IngestOutcome(observation=existing, created=False)

        obs = Observation(
            device_pk=device.id,
            device_observation_id=payload.observation_id,
            observed_at=payload.observed_at,
            quality_state=payload.quality_state,
            feature_vector=payload.feature_vector,
            model_id=payload.model_id,
            model_version=payload.model_version,
            score=payload.score,
            score_semantic=payload.score_semantic,
            score_details=payload.score_details,
        )
        self.observations.add(obs)
        self.devices.touch_last_seen(device)

        self._record_audit(
            AuditAction.TELEMETRY_INGESTED,
            device=device,
            target_id=obs.id,
            metadata={"observation_id": payload.observation_id},
        )
        self.session.commit()
        return IngestOutcome(observation=obs, created=True)

    # ------------------------------------------------------------------
    # History and detail
    # ------------------------------------------------------------------
    def list_observations(
        self,
        *,
        device_pk: str | None = None,
        since: datetime | None = None,
        cursor: str | None = None,
        limit: int = 50,
    ) -> tuple[list[Observation], str | None]:
        """Return a page of observations and the next cursor (or None).

        The cursor encodes ``(observed_at, id)`` as a base64 JSON object. It
        is opaque to clients and stable across releases as long as the
        ordering is unchanged.
        """
        decoded = _decode_cursor(cursor) if cursor else None

        stmt = select(Observation)
        if device_pk is not None:
            stmt = stmt.where(Observation.device_pk == device_pk)
        if since is not None:
            stmt = stmt.where(Observation.observed_at >= since)
        if decoded is not None:
            last_at, last_id = decoded
            # Composite cursor: strictly older than (last_at, last_id).
            stmt = stmt.where(
                (Observation.observed_at < last_at)
                | ((Observation.observed_at == last_at) & (Observation.id < last_id))
            )
        stmt = stmt.order_by(
            Observation.observed_at.desc(), Observation.id.desc()
        ).limit(limit + 1)

        rows = list(self.session.scalars(stmt))
        next_cursor: str | None = None
        if len(rows) > limit:
            last_visible = rows[limit - 1]
            next_cursor = _encode_cursor(last_visible.observed_at, last_visible.id)
            rows = rows[:limit]

        return rows, next_cursor

    def get_observation(self, observation_pk: str) -> Observation:
        obs = self.observations.get(observation_pk)
        if obs is None:
            raise NotFoundError("Observation not found")
        return obs

    def get_observation_detail(
        self, observation_pk: str
    ) -> tuple[Observation, InferenceResult | None, TriageRecord | None]:
        """Return the observation plus its inference result and latest triage record."""
        obs = self.get_observation(observation_pk)
        inference = self.session.scalar(
            select(InferenceResult).where(InferenceResult.observation_id == obs.id)
        )
        latest_triage = self.session.scalar(
            select(TriageRecord)
            .where(TriageRecord.observation_id == obs.id)
            .order_by(TriageRecord.created_at.desc())
            .limit(1)
        )
        return obs, inference, latest_triage

    # ------------------------------------------------------------------
    # Audit
    # ------------------------------------------------------------------
    def _record_audit(
        self,
        action: AuditAction,
        *,
        device: Device | None = None,
        actor_id: str | None = None,
        target_id: str | None = None,
        metadata: dict | None = None,
    ) -> None:
        self.session.add(
            AuditEvent(
                actor_id=actor_id,
                actor_device_id=device.id if device else None,
                action=action.value,
                outcome="success",
                target_type="observation",
                target_id=target_id,
                request_id=request_id_ctx.get(),
                metadata_json=metadata,
            )
        )


# ---------------------------------------------------------------------------
# Cursor helpers
# ---------------------------------------------------------------------------
def _encode_cursor(observed_at: datetime, row_id: str) -> str:
    raw = json.dumps(
        {"t": observed_at.isoformat(), "id": row_id}, separators=(",", ":")
    ).encode("utf-8")
    return base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")


def _decode_cursor(cursor: str) -> tuple[datetime, str]:
    pad = "=" * (-len(cursor) % 4)
    try:
        raw = base64.urlsafe_b64decode(cursor + pad)
        data = json.loads(raw)
        return datetime.fromisoformat(data["t"]), str(data["id"])
    except (ValueError, KeyError, binascii.Error) as exc:
        raise BadRequestError("Invalid cursor") from exc
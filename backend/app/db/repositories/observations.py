"""Observation repository."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import select

from app.db.repositories.base import Repository
from app.models.observation import Observation


class ObservationRepository(Repository[Observation]):
    model = Observation

    def by_device_observation(
        self, device_pk: str, observation_id: str
    ) -> Observation | None:
        stmt = select(Observation).where(
            Observation.device_pk == device_pk,
            Observation.device_observation_id == observation_id,
        )
        return self.session.scalar(stmt)

    def list_recent(
        self,
        *,
        device_pk: str | None = None,
        since: datetime | None = None,
        offset: int = 0,
        limit: int = 100,
    ) -> list[Observation]:
        stmt = select(Observation)
        if device_pk is not None:
            stmt = stmt.where(Observation.device_pk == device_pk)
        if since is not None:
            stmt = stmt.where(Observation.observed_at >= since)
        stmt = (
            stmt.order_by(Observation.observed_at.desc())
            .offset(offset)
            .limit(limit)
        )
        return list(self.session.scalars(stmt))
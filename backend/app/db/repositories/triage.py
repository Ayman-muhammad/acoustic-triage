"""Triage repository."""

from __future__ import annotations

from sqlalchemy import select

from app.db.repositories.base import Repository
from app.models.triage_record import TriageRecord


class TriageRepository(Repository[TriageRecord]):
    model = TriageRecord

    def list_by_status(
        self, status: str, *, offset: int = 0, limit: int = 100
    ) -> list[TriageRecord]:
        stmt = (
            select(TriageRecord)
            .where(TriageRecord.status == status)
            .order_by(TriageRecord.created_at.asc())
            .offset(offset)
            .limit(limit)
        )
        return list(self.session.scalars(stmt))

    def list_for_observation(self, observation_id: str) -> list[TriageRecord]:
        stmt = (
            select(TriageRecord)
            .where(TriageRecord.observation_id == observation_id)
            .order_by(TriageRecord.created_at.asc())
        )
        return list(self.session.scalars(stmt))
"""Triage workflow endpoints.

Enqueue and transition are admin/nurse only. A viewer cannot drive the
workflow; that is a deliberate separation of concerns.

Transition path shape
---------------------
``POST /api/v1/triage/observation/{observation_pk}/transition``

The path is keyed on the observation, not the triage record. Because
transitions are append-only, the "current" triage record is derived from
the observation, and the client should never have to track a moving id.
"""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, status

from app.api.dependencies import DbDep, RequireAdminOrNurse
from app.schemas.common import Page, PageMeta
from app.schemas.triage import TriageEnqueue, TriageRead, TriageTransition
from app.services.triage import TriageService

router = APIRouter(prefix="/triage", tags=["triage"])


@router.post(
    "",
    response_model=TriageRead,
    status_code=status.HTTP_201_CREATED,
    summary="Enqueue an observation for review (admin or nurse)",
)
def enqueue(
    payload: TriageEnqueue,
    db: DbDep,
    actor: RequireAdminOrNurse,
) -> Any:
    service = TriageService(db)
    return service.enqueue(
        observation_pk=payload.observation_id,
        notes=payload.notes,
        actor_id=actor.id,
    )


@router.post(
    "/observation/{observation_pk}/transition",
    response_model=TriageRead,
    summary="Transition the current triage state of an observation (admin or nurse)",
)
def transition(
    observation_pk: str,
    payload: TriageTransition,
    db: DbDep,
    actor: RequireAdminOrNurse,
) -> Any:
    service = TriageService(db)
    return service.transition(
        observation_pk=observation_pk,
        new_status=payload.status,
        notes=payload.notes,
        actor_id=actor.id,
    )


@router.get(
    "",
    response_model=Page[TriageRead],
    summary="List triage records (admin or nurse)",
)
def list_triage(
    db: DbDep,
    _viewer: RequireAdminOrNurse,
    status_filter: str | None = None,
    offset: int = 0,
    limit: int = 100,
) -> Any:
    service = TriageService(db)
    items = service.list_by_status(status=status_filter, offset=offset, limit=limit)
    return Page[TriageRead](
        items=[TriageRead.model_validate(r) for r in items],
        meta=PageMeta(offset=offset, limit=limit, total=len(items)),
    )


@router.get(
    "/{triage_pk}",
    response_model=TriageRead,
    summary="Triage record detail (admin or nurse)",
)
def get_triage(
    triage_pk: str,
    db: DbDep,
    _viewer: RequireAdminOrNurse,
) -> Any:
    return TriageService(db).get(triage_pk)


@router.get(
    "/observation/{observation_pk}",
    response_model=list[TriageRead],
    summary="Full triage history for an observation (admin or nurse)",
)
def history_for_observation(
    observation_pk: str,
    db: DbDep,
    _viewer: RequireAdminOrNurse,
) -> Any:
    service = TriageService(db)
    return [
        TriageRead.model_validate(r)
        for r in service.history_for_observation(observation_pk)
    ]
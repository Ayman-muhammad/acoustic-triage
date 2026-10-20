"""Telemetry ingestion and observation history endpoints.

Ingestion is authenticated by device key only. History and detail are
available to any authenticated human user; the platform does not hide
observation content from viewers, only the ability to change it.
"""

from __future__ import annotations

from datetime import datetime
from typing import Annotated, Any

from fastapi import APIRouter, Query, Response, status

from app.api.dependencies import CurrentDevice, CurrentUser, DbDep
from app.core.constants import DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT
from app.schemas.common import CursorMeta, CursorPage
from app.schemas.observation import (
    InferenceResultRead,
    ObservationCreate,
    ObservationDetail,
    ObservationRead,
)
from app.services.telemetry import TelemetryService

router = APIRouter(tags=["telemetry"])


@router.post(
    "/telemetry",
    response_model=ObservationRead,
    status_code=status.HTTP_201_CREATED,
    summary="Ingest one observation (device key)",
)
def ingest_observation(
    payload: ObservationCreate,
    response: Response,
    device: CurrentDevice,
    db: DbDep,
) -> Any:
    """Ingest an observation.

    Returns HTTP 201 on first insert, HTTP 200 on idempotent replay. Both
    responses carry the same body shape, so devices should treat any 2xx as
    success and simply retry the same payload on transient failures.
    """
    service = TelemetryService(db)
    outcome = service.ingest(device=device, payload=payload)
    if not outcome.created:
        response.status_code = status.HTTP_200_OK
    return outcome.observation


@router.get(
    "/observations",
    response_model=CursorPage[ObservationRead],
    summary="List observations (any authenticated user)",
)
def list_observations(
    db: DbDep,
    _viewer: CurrentUser,
    device_pk: str | None = None,
    since: datetime | None = None,
    cursor: str | None = None,
    limit: Annotated[int, Query(ge=1, le=MAX_PAGE_LIMIT)] = DEFAULT_PAGE_LIMIT,
) -> Any:
    service = TelemetryService(db)
    items, next_cursor = service.list_observations(
        device_pk=device_pk, since=since, cursor=cursor, limit=limit
    )
    return CursorPage[ObservationRead](
        items=[ObservationRead.model_validate(o) for o in items],
        meta=CursorMeta(next_cursor=next_cursor, limit=limit),
    )


@router.get(
    "/observations/{observation_pk}",
    response_model=ObservationDetail,
    summary="Observation detail (any authenticated user)",
)
def get_observation(
    observation_pk: str,
    db: DbDep,
    _viewer: CurrentUser,
) -> Any:
    service = TelemetryService(db)
    obs, inference, latest_triage = service.get_observation_detail(observation_pk)

    return ObservationDetail(
        id=obs.id,
        device_pk=obs.device_pk,
        device_observation_id=obs.device_observation_id,
        observed_at=obs.observed_at,
        ingested_at=obs.ingested_at,
        quality_state=obs.quality_state,
        feature_vector=obs.feature_vector,
        model_id=obs.model_id,
        model_version=obs.model_version,
        score=obs.score,
        score_semantic=obs.score_semantic,
        score_details=obs.score_details,
        inference=(
            InferenceResultRead.model_validate(inference) if inference else None
        ),
        triage_status=latest_triage.status if latest_triage else None,
    )
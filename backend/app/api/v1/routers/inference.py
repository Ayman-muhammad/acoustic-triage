"""Model inference endpoints.

The inference endpoint reads the feature vector stored on an observation,
runs the configured model, and persists the result as an ``InferenceResult``
row. It is idempotent: a second call against the same observation returns
the existing result with HTTP 200 instead of creating a second row.
"""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from fastapi import APIRouter, Response, status
from sqlalchemy import select

from app.api.dependencies import CurrentDeviceOrUser, DbDep
from app.core.constants import AuditAction
from app.core.errors import UnprocessableEntityError
from app.core.logging import request_id_ctx
from app.db.repositories.observations import ObservationRepository
from app.models.audit_event import AuditEvent
from app.models.inference_result import InferenceResult
from app.models.observation import Observation
from app.schemas.inference import InferenceResponse
from app.services.model_inference import (
    FeatureVector,
    build_default_model,
)

router = APIRouter(tags=["inference"])


def _extract_feature_vector(obs: Observation) -> FeatureVector:
    """Convert a stored observation's ``feature_vector`` into a FeatureVector.

    The stored shape is ``{"names": [...], "values": [...]}``. Anything
    else is a contract violation and is rejected with 422.
    """
    fv = obs.feature_vector
    if not isinstance(fv, dict):
        raise UnprocessableEntityError(
            "Observation has no feature_vector; cannot run inference"
        )

    names = fv.get("names")
    values = fv.get("values")
    if not isinstance(names, list) or not isinstance(values, list):
        raise UnprocessableEntityError(
            "feature_vector must be {'names': [...], 'values': [...]}"
        )
    if len(names) != len(values):
        raise UnprocessableEntityError(
            "feature_vector names and values have different lengths"
        )

    try:
        names_t = tuple(str(n) for n in names)
        values_t = tuple(float(v) for v in values)
    except (TypeError, ValueError) as exc:
        raise UnprocessableEntityError(
            "feature_vector values must be numeric"
        ) from exc

    return FeatureVector(names=names_t, values=values_t)


@router.post(
    "/telemetry/{observation_id}/infer",
    response_model=InferenceResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Run model inference on a stored observation",
)
def infer(
    observation_id: str,
    response: Response,
    db: DbDep,
    auth: CurrentDeviceOrUser,
) -> Any:
    auth.require_one()

    obs_repo = ObservationRepository(db)
    obs = obs_repo.get(observation_id)
    if obs is None:
        from app.core.errors import NotFoundError

        raise NotFoundError("Observation not found")

    # Idempotency: return the existing row if present.
    existing = db.scalar(
        select(InferenceResult).where(
            InferenceResult.observation_id == obs.id
        )
    )
    if existing is not None:
        response.status_code = status.HTTP_200_OK
        return InferenceResponse(
            status="ok",
            observation_id=obs.id,
            model_id=existing.model_id,
            model_version=existing.model_version,
            score=existing.output.get("score"),
            score_semantic=existing.output.get("score_semantic"),
            details=existing.output.get("details", {}),
            produced_at=existing.produced_at,
        )

    features = _extract_feature_vector(obs)
    model = build_default_model()

    try:
        result = model.predict(features)
    except Exception as exc:
        # Model-level failures are recorded but do not crash the request
        # if they carry a structured status. Any unexpected exception is
        # converted to a stored "unavailable" result so the caller still
        # receives a well-shaped response and the failure is auditable.
        from app.services.model_inference import InferenceResult as IR

        result = IR(
            status="unavailable",
            model_id=getattr(model, "model_id", "unknown"),
            model_version=getattr(model, "model_version", "0"),
            score=None,
            score_semantic=None,
            details={"error": str(exc)},
        )

    # Persist the result whether or not it succeeded. This is deliberate:
    # an audit trail of "inference was attempted and failed" is more useful
    # than silently swallowing the failure.
    payload = {
        "score": result.score,
        "score_semantic": result.score_semantic,
        "status": result.status,
        "details": result.details,
    }
    row = InferenceResult(
        observation_id=obs.id,
        model_id=result.model_id,
        model_version=result.model_version,
        output=payload,
    )
    db.add(row)
    db.flush()

    # Best-effort mirror: if the model produced a calibrated probability,
    # copy it onto the observation's score fields. This is the only place
    # the observation's score can be set after ingestion, and it is
    # restricted to calibrated_probability values.
    if (
        result.status == "ok"
        and result.score is not None
        and result.score_semantic == "calibrated_probability"
    ):
        obs.score = result.score
        obs.score_semantic = result.score_semantic
        obs.model_id = result.model_id
        obs.model_version = result.model_version
        obs.score_details = result.details

    db.add(
        AuditEvent(
            actor_id=auth.user.id if auth.user else None,
            actor_device_id=auth.device.id if auth.device else None,
            action=AuditAction.TELEMETRY_INGESTED.value,
            outcome="success" if result.status == "ok" else "failure",
            target_type="observation",
            target_id=obs.id,
            request_id=request_id_ctx.get(),
            metadata_json={
                "inference": True,
                "model_id": result.model_id,
                "model_version": result.model_version,
                "status": result.status,
            },
        )
    )
    db.commit()

    return InferenceResponse(
        status=result.status,
        observation_id=obs.id,
        model_id=result.model_id,
        model_version=result.model_version,
        score=result.score,
        score_semantic=result.score_semantic,
        details=result.details,
        produced_at=datetime.now(tz=UTC),
    )
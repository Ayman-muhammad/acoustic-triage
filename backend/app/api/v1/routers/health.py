"""Liveness and readiness endpoints.

* ``/health`` is a pure liveness probe. It must not touch external systems so
  that an orchestrator can distinguish a hung process from a healthy but
  not-ready one.
* ``/ready`` checks the database. It returns HTTP 503 when the database is
  unreachable so a load balancer stops routing traffic.
"""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Response, status
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app import __version__
from app.api.dependencies import DbDep, SettingsDep

router = APIRouter(tags=["health"])


@router.get("/health", summary="Liveness probe")
def health(settings: SettingsDep) -> dict[str, Any]:
    return {
        "status": "ok",
        "version": __version__,
        "app": settings.app_name,
        "env": settings.app_env,
    }


@router.get("/ready", summary="Readiness probe")
def ready(response: Response, db: DbDep) -> dict[str, Any]:
    try:
        db.execute(text("SELECT 1"))
    except SQLAlchemyError:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
        return {"status": "not_ready", "database": "unreachable"}
    return {"status": "ready", "database": "ok"}
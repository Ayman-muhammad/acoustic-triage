"""Aggregate router for API v1."""

from __future__ import annotations

from fastapi import APIRouter

from app.api.v1.routers import (
    audit,
    auth,
    devices,
    health,
    inference,
    telemetry,
    triage,
    users,
)

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(devices.router)
api_router.include_router(telemetry.router)
api_router.include_router(inference.router)
api_router.include_router(triage.router)
api_router.include_router(audit.router)
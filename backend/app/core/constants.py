"""Enumerations and constants shared across the backend.

These names are part of the public contract and must stay stable once they
appear in the API, the database, or the frontend TypeScript types.
"""

from __future__ import annotations

from enum import StrEnum


class AppEnv(StrEnum):
    DEVELOPMENT = "development"
    TESTING = "testing"
    PRODUCTION = "production"


class Role(StrEnum):
    """Human-user roles. Device credentials are a separate domain."""

    ADMIN = "admin"
    NURSE = "nurse"
    VIEWER = "viewer"


class ScoreSemantic(StrEnum):
    """Explicit meaning of a numeric score attached to an observation."""

    ANOMALY_SCORE = "anomaly_score"
    MODEL_CONFIDENCE = "model_confidence"
    CALIBRATED_PROBABILITY = "calibrated_probability"
    CLINICAL_RISK = "clinical_risk"


class AuditAction(StrEnum):
    """Stable identifiers for audit-event rows."""

    AUTH_LOGIN_SUCCESS = "auth.login.success"
    AUTH_LOGIN_FAILURE = "auth.login.failure"
    AUTH_LOGIN_LOCKED = "auth.login.locked"
    AUTH_REGISTER_SUCCESS = "auth.register.success"
    AUTH_REGISTER_FAILURE = "auth.register.failure"
    AUTH_REGISTER_LOCKED = "auth.register.locked"
    AUTH_LOGOUT = "auth.logout"
    AUTH_REFRESH_SUCCESS = "auth.refresh.success"
    AUTH_REFRESH_REPLAY = "auth.refresh.replay"
    AUTH_REFRESH_INVALID = "auth.refresh.invalid"
    USER_CREATED = "user.created"
    USER_UPDATED = "user.updated"
    USER_DEACTIVATED = "user.deactivated"
    DEVICE_REGISTERED = "device.registered"
    DEVICE_UPDATED = "device.updated"
    DEVICE_REVOKED = "device.revoked"
    TELEMETRY_INGESTED = "telemetry.ingested"
    TELEMETRY_DUPLICATE = "telemetry.duplicate"
    TELEMETRY_REJECTED = "telemetry.rejected"
    TRIAGE_ENQUEUED = "triage.enqueued"
    TRIAGE_TRANSITIONED = "triage.transitioned"


class TriageStatus(StrEnum):
    PENDING = "pending"
    IN_REVIEW = "in_review"
    REVIEWED = "reviewed"
    ESCALATED = "escalated"
    DISMISSED = "dismissed"


class QualityState(StrEnum):
    UNKNOWN = "unknown"
    GOOD = "good"
    DEGRADED = "degraded"
    INVALID = "invalid"


class TokenType(StrEnum):
    ACCESS = "access"
    REFRESH = "refresh"


API_V1_PREFIX_DEFAULT = "/api/v1"
REQUEST_ID_HEADER = "X-Request-ID"
CSRF_HEADER = "X-CSRF-Token"
CSRF_COOKIE = "csrf_token"
ACCESS_COOKIE = "access_token"
REFRESH_COOKIE = "refresh_token"
DEVICE_KEY_HEADER = "X-Device-Key"

DEFAULT_LOG_LEVEL = "INFO"
DEFAULT_CORS_ORIGINS = "http://localhost:3000"
DEFAULT_DATABASE_URL = "sqlite:///./acoustic_triage.db"
MIN_SECRET_KEY_LENGTH = 32
MIN_PASSWORD_LENGTH = 12

LOGIN_RATE_LIMIT_ATTEMPTS = 5
LOGIN_RATE_LIMIT_WINDOW_SECONDS = 300

REGISTER_RATE_LIMIT_ATTEMPTS = 3
REGISTER_RATE_LIMIT_WINDOW_SECONDS = 900

MAX_INGEST_BYTES = 262_144

DEFAULT_PAGE_LIMIT = 50
MAX_PAGE_LIMIT = 200
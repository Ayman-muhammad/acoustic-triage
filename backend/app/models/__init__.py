"""Model registry.

Importing this module ensures every model class is registered with
``Base.metadata`` so that ``Base.metadata.create_all()`` sees them.
Keep this file in sync whenever a new model module is added.
"""

from __future__ import annotations

from app.models.audit_event import AuditEvent
from app.models.device import Device
from app.models.inference_result import InferenceResult
from app.models.observation import Observation
from app.models.refresh_token import RefreshToken
from app.models.triage_record import TriageRecord
from app.models.user import User

__all__ = [
    "AuditEvent",
    "Device",
    "InferenceResult",
    "Observation",
    "RefreshToken",
    "TriageRecord",
    "User",
]
"""Typed configuration for the edge simulator.

Reads from environment variables (including a local ``.env`` file) and
from CLI flags via ``main.py``. CLI flags take precedence over env vars.
"""

from __future__ import annotations

from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class EdgeSettings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    api_base_url: str = Field(default="http://127.0.0.1:8000")
    device_id: str = Field(default="")
    device_api_key: str = Field(default="")
    model_artifact_path: Path = Field(default=Path("../artifacts/baseline_model.joblib"))
    interval_seconds: float = Field(default=5.0, gt=0)
    sample_rate_hz: int = Field(default=16_000, ge=8_000, le=48_000)
    log_level: str = Field(default="INFO")


def load_settings() -> EdgeSettings:
    return EdgeSettings()
"""Typed application settings.

Design notes
------------
* One ``Settings`` instance per process, lazily created via ``get_settings``.
* Validation is strict in production, lenient in development and testing so
  that the project runs out of the box locally while remaining safe to deploy.
* ``CORS_ORIGINS`` is a plain string, parsed in a property. Pydantic-settings
  v2 tries to JSON-decode ``list`` fields, which breaks the natural
  comma-separated form used in ``.env.example``.
* Rate limits are exposed as settings so that test environments can raise
  them without editing code. The defaults are the production values.
"""

from __future__ import annotations

import secrets
from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

from app.core.constants import (
    API_V1_PREFIX_DEFAULT,
    DEFAULT_CORS_ORIGINS,
    DEFAULT_DATABASE_URL,
    DEFAULT_LOG_LEVEL,
    LOGIN_RATE_LIMIT_ATTEMPTS,
    LOGIN_RATE_LIMIT_WINDOW_SECONDS,
    MIN_SECRET_KEY_LENGTH,
    REGISTER_RATE_LIMIT_ATTEMPTS,
    REGISTER_RATE_LIMIT_WINDOW_SECONDS,
)


_KNOWN_PLACEHOLDER_SECRETS: frozenset[str] = frozenset(
    {
        "",
        "changeme",
        "secret",
        "replace-before-running",
        "replace-with-a-random-secret-before-running",
    }
)

_ALLOWED_LOG_LEVELS: frozenset[str] = frozenset(
    {"CRITICAL", "ERROR", "WARNING", "INFO", "DEBUG"}
)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # --- Application --------------------------------------------------
    app_name: str = "A-Triage"
    app_env: Literal["development", "testing", "production"] = "development"
    debug: bool = False
    api_v1_prefix: str = API_V1_PREFIX_DEFAULT

    # --- Security -----------------------------------------------------
    secret_key: SecretStr = SecretStr("")
    access_token_expire_minutes: int = Field(default=15, ge=1, le=1440)
    refresh_token_expire_days: int = Field(default=7, ge=1, le=365)

    # --- Rate limiting ------------------------------------------------
    # Values are per-process. Multi-worker deployments multiply them by
    # the worker count. See docs/KNOWN_LIMITATIONS.md. Exposed via env
    # vars so tests can raise them without touching code.
    login_rate_limit_attempts: int = Field(
        default=LOGIN_RATE_LIMIT_ATTEMPTS, ge=1
    )
    login_rate_limit_window_seconds: int = Field(
        default=LOGIN_RATE_LIMIT_WINDOW_SECONDS, ge=1
    )
    register_rate_limit_attempts: int = Field(
        default=REGISTER_RATE_LIMIT_ATTEMPTS, ge=1
    )
    register_rate_limit_window_seconds: int = Field(
        default=REGISTER_RATE_LIMIT_WINDOW_SECONDS, ge=1
    )

    # --- Database -----------------------------------------------------
    database_url: str = DEFAULT_DATABASE_URL

    # --- HTTP ---------------------------------------------------------
    cors_origins: str = DEFAULT_CORS_ORIGINS

    # --- Logging ------------------------------------------------------
    log_level: str = DEFAULT_LOG_LEVEL

    # --- Model inference ---------------------------------------------
    model_artifact_dir: Path = Path("artifacts")
    model_default_id: str = "baseline-rf-v1"

    # ------------------------------------------------------------------
    # Derived values
    # ------------------------------------------------------------------
    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def is_production(self) -> bool:
        return self.app_env == "production"

    @property
    def is_development(self) -> bool:
        return self.app_env == "development"

    @property
    def is_testing(self) -> bool:
        return self.app_env == "testing"

    # ------------------------------------------------------------------
    # Field validation
    # ------------------------------------------------------------------
    @field_validator("log_level")
    @classmethod
    def _validate_log_level(cls, v: str) -> str:
        upper = v.upper()
        if upper not in _ALLOWED_LOG_LEVELS:
            raise ValueError(
                f"log_level must be one of {sorted(_ALLOWED_LOG_LEVELS)}, got {v!r}"
            )
        return upper

    @field_validator("api_v1_prefix")
    @classmethod
    def _validate_api_prefix(cls, v: str) -> str:
        if not v.startswith("/"):
            raise ValueError("api_v1_prefix must begin with '/'")
        stripped = v.rstrip("/")
        if not stripped:
            raise ValueError("api_v1_prefix must not be empty")
        return stripped

    @field_validator("database_url")
    @classmethod
    def _validate_database_url(cls, v: str) -> str:
        if not v:
            raise ValueError("database_url must not be empty")
        return v

    # ------------------------------------------------------------------
    # Cross-field validation
    # ------------------------------------------------------------------
    @model_validator(mode="after")
    def _enforce_production_safety(self) -> Settings:
        raw_secret = self.secret_key.get_secret_value()

        if self.is_production:
            if self.debug:
                raise ValueError("DEBUG must be false when APP_ENV=production")
            if self.database_url.startswith("sqlite"):
                raise ValueError(
                    "SQLite is not permitted when APP_ENV=production; use a "
                    "concurrent-safe database such as PostgreSQL"
                )
            if "*" in self.cors_origins_list:
                raise ValueError(
                    "Wildcard CORS is not permitted when APP_ENV=production"
                )
            if (
                raw_secret in _KNOWN_PLACEHOLDER_SECRETS
                or len(raw_secret) < MIN_SECRET_KEY_LENGTH
            ):
                raise ValueError(
                    f"SECRET_KEY must be at least {MIN_SECRET_KEY_LENGTH} "
                    "characters and must not be a placeholder when "
                    "APP_ENV=production"
                )

        return self


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()


def generate_secret_key() -> str:
    return secrets.token_urlsafe(48)
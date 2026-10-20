from __future__ import annotations

import pytest
from app.core.config import Settings, generate_secret_key
from pydantic import ValidationError


def _base_kwargs(**overrides: object) -> dict:
    kwargs: dict = {
        "app_env": "development",
        "debug": False,
        "secret_key": "x" * 48,
        "database_url": "sqlite:///./local.db",
        "cors_origins": "http://localhost:3000",
        "log_level": "INFO",
    }
    kwargs.update(overrides)
    return kwargs


def test_defaults_are_development_safe() -> None:
    s = Settings(**_base_kwargs())
    assert s.app_env == "development"
    assert s.is_development
    assert s.cors_origins_list == ["http://localhost:3000"]


def test_cors_parses_comma_separated_values() -> None:
    s = Settings(
        **_base_kwargs(cors_origins="http://a.test, http://b.test ,,http://c.test")
    )
    assert s.cors_origins_list == ["http://a.test", "http://b.test", "http://c.test"]


def test_log_level_must_be_known() -> None:
    with pytest.raises(ValidationError):
        Settings(**_base_kwargs(log_level="LOUD"))


def test_api_prefix_must_start_with_slash() -> None:
    with pytest.raises(ValidationError):
        Settings(**_base_kwargs(api_v1_prefix="api/v1"))


def test_production_rejects_debug() -> None:
    with pytest.raises(ValidationError):
        Settings(**_base_kwargs(app_env="production", debug=True))


def test_production_rejects_sqlite() -> None:
    with pytest.raises(ValidationError):
        Settings(
            **_base_kwargs(
                app_env="production",
                database_url="sqlite:///./prod.db",
            )
        )


def test_production_rejects_wildcard_cors() -> None:
    with pytest.raises(ValidationError):
        Settings(
            **_base_kwargs(
                app_env="production",
                database_url="postgresql+psycopg://u:p@host/db",
                cors_origins="*",
            )
        )


def test_production_rejects_placeholder_secret() -> None:
    with pytest.raises(ValidationError):
        Settings(
            **_base_kwargs(
                app_env="production",
                database_url="postgresql+psycopg://u:p@host/db",
                secret_key="replace-before-running",
            )
        )


def test_production_rejects_short_secret() -> None:
    with pytest.raises(ValidationError):
        Settings(
            **_base_kwargs(
                app_env="production",
                database_url="postgresql+psycopg://u:p@host/db",
                secret_key="too-short",
            )
        )


def test_production_accepts_well_formed_settings() -> None:
    s = Settings(
        **_base_kwargs(
            app_env="production",
            database_url="postgresql+psycopg://u:p@host/db",
            secret_key="x" * 48,
            cors_origins="https://dashboard.example.com",
        )
    )
    assert s.is_production
    assert s.cors_origins_list == ["https://dashboard.example.com"]


def test_generate_secret_key_is_random_and_sufficient_length() -> None:
    a = generate_secret_key()
    b = generate_secret_key()
    assert a != b
    assert len(a) >= 40
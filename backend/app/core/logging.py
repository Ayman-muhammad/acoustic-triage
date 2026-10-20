"""Structured logging configuration.

* JSON output outside development; human-readable output in development.
* A request-id context variable is injected into every record so logs from a
  single request can be correlated end to end.
* The formatter is defensive: it prints only a fixed set of extra fields, so
  an accidental ``logger.info(..., extra={"password": ...})`` cannot leak.
"""

from __future__ import annotations

import json
import logging
import sys
from contextvars import ContextVar
from datetime import UTC, datetime
from typing import Any

request_id_ctx: ContextVar[str | None] = ContextVar("request_id", default=None)

_SAFE_EXTRA_KEYS: frozenset[str] = frozenset(
    {
        "event",
        "user_id",
        "device_id",
        "path",
        "method",
        "status_code",
        "duration_ms",
    }
)


class _RequestIdFilter(logging.Filter):
    def filter(self, record: logging.LogRecord) -> bool:
        record.request_id = request_id_ctx.get() or "-"
        return True


class _JsonFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        payload: dict[str, Any] = {
            "ts": datetime.now(tz=UTC)
            .isoformat(timespec="milliseconds")
            .replace("+00:00", "Z"),
            "level": record.levelname,
            "logger": record.name,
            "msg": record.getMessage(),
            "request_id": getattr(record, "request_id", "-"),
        }

        for key in _SAFE_EXTRA_KEYS:
            value = getattr(record, key, None)
            if value is not None:
                payload[key] = value

        if record.exc_info:
            payload["exc"] = self.formatException(record.exc_info)

        return json.dumps(payload, ensure_ascii=False, default=str)


class _HumanFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        rid = getattr(record, "request_id", "-")
        head = (
            f"{self.formatTime(record, '%H:%M:%S')} "
            f"{record.levelname:<7} "
            f"[{rid}] "
            f"{record.name}: {record.getMessage()}"
        )
        extras: list[str] = []
        for key in _SAFE_EXTRA_KEYS:
            value = getattr(record, key, None)
            if value is not None:
                extras.append(f"{key}={value}")
        if extras:
            head += " " + " ".join(extras)
        if record.exc_info:
            head += "\n" + self.formatException(record.exc_info)
        return head


def configure_logging(level: str, *, structured: bool) -> None:
    """Idempotently install the root log handler.

    Safe to call more than once; previous handlers are removed so that
    repeated application creation (as in tests) does not multiply output.
    """
    root = logging.getLogger()
    for handler in list(root.handlers):
        root.removeHandler(handler)

    handler = logging.StreamHandler(stream=sys.stdout)
    handler.addFilter(_RequestIdFilter())
    handler.setFormatter(_JsonFormatter() if structured else _HumanFormatter())

    root.addHandler(handler)
    root.setLevel(level.upper())

    # Third-party loggers that would otherwise be noisy in development.
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)
    logging.getLogger("uvicorn.error").setLevel(logging.INFO)
    logging.getLogger("sqlalchemy.engine").setLevel(logging.WARNING)
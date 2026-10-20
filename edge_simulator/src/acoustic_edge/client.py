"""HTTP client for the A-Triage backend.

Bounded retry with exponential backoff. Retries 5xx and network errors.
Does not retry 4xx: a wrong device key or malformed payload will not fix
itself.

Every request carries the same ``observation_id`` so that the backend's
idempotency on ``(device_id, observation_id)`` makes retries safe.
"""

from __future__ import annotations

import logging
import time
from dataclasses import dataclass
from typing import Any

import httpx

logger = logging.getLogger("acoustic_edge.client")


_RETRYABLE_STATUSES = frozenset({500, 502, 503, 504})


@dataclass
class ClientResult:
    status_code: int
    body: dict[str, Any]
    attempts: int


class BackendClient:
    def __init__(
        self,
        *,
        base_url: str,
        device_api_key: str,
        timeout_seconds: float = 10.0,
        max_attempts: int = 5,
        base_backoff_seconds: float = 1.0,
        max_backoff_seconds: float = 30.0,
    ) -> None:
        self._base = base_url.rstrip("/")
        self._key = device_api_key
        self._timeout = timeout_seconds
        self._max_attempts = max_attempts
        self._base_backoff = base_backoff_seconds
        self._max_backoff = max_backoff_seconds

    def _headers(self) -> dict[str, str]:
        return {
            "Content-Type": "application/json",
            "Accept": "application/json",
            "X-Device-Key": self._key,
        }

    def _backoff(self, attempt: int) -> float:
        # attempt is 1-indexed. 1 -> base, 2 -> 2*base, 3 -> 4*base, capped.
        return min(self._max_backoff, self._base_backoff * (2 ** (attempt - 1)))

    def health_check(self) -> ClientResult:
        return self._request("GET", "/api/v1/health", body=None, use_key=False)

    def send_observation(self, payload: dict[str, Any]) -> ClientResult:
        return self._request("POST", "/api/v1/telemetry", body=payload, use_key=True)

    def _request(
        self,
        method: str,
        path: str,
        *,
        body: dict[str, Any] | None,
        use_key: bool,
    ) -> ClientResult:
        url = f"{self._base}{path}"
        last_exc: Exception | None = None

        for attempt in range(1, self._max_attempts + 1):
            try:
                headers = self._headers() if use_key else {"Accept": "application/json"}
                with httpx.Client(timeout=self._timeout) as client:
                    response = client.request(method, url, json=body, headers=headers)

                if response.status_code in _RETRYABLE_STATUSES:
                    logger.warning(
                        "backend_retryable",
                        extra={
                            "event": "edge.retryable",
                            "attempt": attempt,
                            "status": response.status_code,
                            "path": path,
                        },
                    )
                    if attempt == self._max_attempts:
                        return ClientResult(
                            status_code=response.status_code,
                            body=_safe_json(response),
                            attempts=attempt,
                        )
                    time.sleep(self._backoff(attempt))
                    continue

                return ClientResult(
                    status_code=response.status_code,
                    body=_safe_json(response),
                    attempts=attempt,
                )
            except (httpx.TransportError, httpx.TimeoutException) as exc:
                last_exc = exc
                logger.warning(
                    "backend_transport_error",
                    extra={
                        "event": "edge.transport_error",
                        "attempt": attempt,
                        "error": str(exc),
                    },
                )
                if attempt == self._max_attempts:
                    raise
                time.sleep(self._backoff(attempt))

        # Only reachable if the loop ends without returning or raising.
        if last_exc is not None:
            raise last_exc
        raise RuntimeError("unreachable: retry loop exited without result")


def _safe_json(response: httpx.Response) -> dict[str, Any]:
    try:
        return response.json()
    except ValueError:
        return {"raw": response.text}
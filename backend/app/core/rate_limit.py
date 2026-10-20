"""In-process token-bucket rate limiter.

Scope and limitations
---------------------
This limiter exists to blunt credential-stuffing against a single-process
deployment. It is intentionally NOT a distributed limiter: it stores state
in the process, so running multiple Uvicorn workers multiplies the effective
limit by the worker count. Production deployments that need a hard limit
must place a real rate limiter (nginx, Cloudflare, or a Redis-backed one) in
front of the API. That limitation is documented here deliberately so that
nobody claims more than the code delivers.
"""

from __future__ import annotations

import threading
import time
from dataclasses import dataclass, field


@dataclass
class _Bucket:
    tokens: float
    last_refill: float = field(default_factory=time.monotonic)


class TokenBucketLimiter:
    """Thread-safe token-bucket limiter keyed by an arbitrary string."""

    def __init__(self, *, capacity: int, refill_seconds: float) -> None:
        if capacity <= 0:
            raise ValueError("capacity must be positive")
        if refill_seconds <= 0:
            raise ValueError("refill_seconds must be positive")
        self._capacity = float(capacity)
        self._refill_per_second = capacity / refill_seconds
        self._buckets: dict[str, _Bucket] = {}
        self._lock = threading.Lock()

    def allow(self, key: str) -> bool:
        """Consume one token. Returns False when the bucket is empty."""
        now = time.monotonic()
        with self._lock:
            bucket = self._buckets.get(key)
            if bucket is None:
                self._buckets[key] = _Bucket(tokens=self._capacity - 1.0)
                return True

            elapsed = now - bucket.last_refill
            bucket.tokens = min(
                self._capacity, bucket.tokens + elapsed * self._refill_per_second
            )
            bucket.last_refill = now

            if bucket.tokens < 1.0:
                return False
            bucket.tokens -= 1.0
            return True

    def reset(self, key: str) -> None:
        with self._lock:
            self._buckets.pop(key, None)

    def clear(self) -> None:
        with self._lock:
            self._buckets.clear()
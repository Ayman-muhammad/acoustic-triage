"""Custom SQLAlchemy types.

Why this exists
---------------
SQLite's ``DATETIME`` column type does not preserve the ``tzinfo`` of a
datetime. When a ``DateTime(timezone=True)`` column is read back, the value
comes out naive even though it was written aware. That makes comparisons
between read values and application-side aware datetimes raise
``TypeError: can't compare offset-naive and offset-aware datetimes``.

Postgres does not have this problem, but we want identical behavior across
both engines and identical behavior in tests vs production. The cleanest way
to achieve that without silent data loss is to store UTC datetimes as a
**64-bit integer count of microseconds since the Unix epoch**. This is:

* Exact (no float rounding; see note below).
* Sortable and indexable in SQL on both engines.
* Unambiguous (UTC is explicit; there is no tzinfo to lose).
* Symmetric: write path always converts to UTC; read path always returns
  a timezone-aware UTC datetime.

Precision note
--------------
The conversion is done in two integer steps::

    seconds = int(aware_utc.timestamp())
    micros  = aware_utc.microsecond
    stored  = seconds * 1_000_000 + micros

Doing it as ``int(dt.timestamp() * 1_000_000)`` would work for current dates
but loses low-order bits once the float exceeds 2**52 microseconds (year
~2152 from epoch). The two-step integer form is exact for the full range of
64-bit BigIntegers.

Tradeoff: raw SQL inspection of a column value shows a large integer instead
of a human-readable string. Any external reporting tool must call
``datetime.fromtimestamp(value // 1_000_000, tz=UTC).replace(microsecond=value % 1_000_000)``.
This is acceptable; the alternative is silent tz loss.
"""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from sqlalchemy import BigInteger
from sqlalchemy.types import TypeDecorator

_MICROS_PER_SECOND = 1_000_000


class UTCDateTime(TypeDecorator[datetime]):
    """A datetime column that always reads back as tz-aware UTC."""

    impl = BigInteger
    cache_ok = True

    def process_bind_param(
        self, value: datetime | None, dialect: Any
    ) -> int | None:
        if value is None:
            return None
        if value.tzinfo is None:
            raise ValueError(
                "UTCDateTime received a naive datetime; "
                "all writes must be timezone-aware"
            )
        utc_value = value.astimezone(UTC)
        seconds = int(utc_value.timestamp())
        return seconds * _MICROS_PER_SECOND + utc_value.microsecond

    def process_result_value(
        self, value: int | None, dialect: Any
    ) -> datetime | None:
        if value is None:
            return None
        seconds, micros = divmod(int(value), _MICROS_PER_SECOND)
        return datetime.fromtimestamp(seconds, tz=UTC).replace(microsecond=micros)
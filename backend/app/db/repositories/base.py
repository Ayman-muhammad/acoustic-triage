"""Generic repository.

Transaction ownership
---------------------
Repositories never commit. They also do not call ``flush`` from ``add``
unless the caller has opted in. The reason: a caller that wants to test a
constraint violation must be able to catch ``IntegrityError`` from its own
``flush`` call, not from a hidden one inside the repository.

The ``savepoint`` helper provides a safe way to attempt an operation and
recover from failure without poisoning the enclosing transaction.
"""

from __future__ import annotations

from collections.abc import Iterator
from contextlib import contextmanager
from typing import Any, Generic, TypeVar

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.base import Base

ModelT = TypeVar("ModelT", bound=Base)


class Repository(Generic[ModelT]):
    model: type[ModelT]

    def __init__(self, session: Session) -> None:
        self.session = session

    # ------------------------------------------------------------------
    # Read
    # ------------------------------------------------------------------
    def get(self, pk: str) -> ModelT | None:
        return self.session.get(self.model, pk)

    def list(self, *, offset: int = 0, limit: int = 100) -> list[ModelT]:
        stmt = select(self.model).offset(offset).limit(limit)
        return list(self.session.scalars(stmt))

    def count(self) -> int:
        stmt = select(func.count()).select_from(self.model)
        return int(self.session.scalar(stmt) or 0)

    # ------------------------------------------------------------------
    # Write
    # ------------------------------------------------------------------
    def add(self, obj: ModelT) -> ModelT:
        """Stage an object for insert. Does NOT flush.

        The caller decides when to flush or commit. This makes constraint
        violations catchable by the caller and keeps the transaction
        boundary in the service layer.
        """
        self.session.add(obj)
        return obj

    def delete(self, obj: ModelT) -> None:
        """Stage an object for deletion. Does NOT flush."""
        self.session.delete(obj)

    def update(self, obj: ModelT, **fields: Any) -> ModelT:
        """Set attributes on an object. Does NOT flush."""
        for key, value in fields.items():
            if not hasattr(type(obj), key):
                raise AttributeError(
                    f"{type(obj).__name__} has no attribute {key!r}"
                )
            setattr(obj, key, value)
        return obj

    # ------------------------------------------------------------------
    # Savepoint helper
    # ------------------------------------------------------------------
    @contextmanager
    def savepoint(self) -> Iterator[Session]:
        """Run a block inside a SAVEPOINT.

        On exception, the savepoint is rolled back and the exception
        re-raised, leaving the enclosing transaction usable. This is the
        correct pattern for "try to insert; if it conflicts, continue".
        """
        nested = self.session.begin_nested()
        try:
            yield self.session
        except Exception:
            nested.rollback()
            raise
        else:
            nested.commit()
"""Shared Pydantic base classes and envelopes."""

from __future__ import annotations

from typing import Generic, TypeVar

from pydantic import BaseModel, ConfigDict, Field

T = TypeVar("T")


class ORMModel(BaseModel):
    """Base class for schemas that serialize from ORM objects."""

    model_config = ConfigDict(
        from_attributes=True,
        populate_by_name=True,
        str_strip_whitespace=True,
    )


class StrictModel(BaseModel):
    """Base class for request schemas — no unknown fields allowed."""

    model_config = ConfigDict(
        extra="forbid",
        populate_by_name=True,
        str_strip_whitespace=True,
    )


class PageMeta(BaseModel):
    offset: int = Field(ge=0)
    limit: int = Field(ge=1, le=500)
    total: int = Field(ge=0)


class Page(BaseModel, Generic[T]):
    items: list[T]
    meta: PageMeta


class CursorMeta(BaseModel):
    """Cursor-pagination metadata.

    ``next_cursor`` is None when there are no further pages. Clients must
    treat the presence of ``next_cursor`` as the definitive signal that
    another page exists; ``total`` is deliberately not included because it
    is expensive and unnecessary for cursor pagination.
    """

    next_cursor: str | None = None
    limit: int = Field(ge=1, le=500)


class CursorPage(BaseModel, Generic[T]):
    items: list[T]
    meta: CursorMeta
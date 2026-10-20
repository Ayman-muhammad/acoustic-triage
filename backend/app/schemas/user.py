"""User schemas."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import EmailStr, Field

from app.schemas.common import ORMModel, StrictModel

RoleLiteral = Literal["admin", "nurse", "viewer"]


class UserBase(StrictModel):
    email: EmailStr
    full_name: str = Field(default="", max_length=255)
    role: RoleLiteral = "viewer"


class UserCreate(UserBase):
    password: str = Field(min_length=12, max_length=256)


class UserUpdate(StrictModel):
    full_name: str | None = Field(default=None, max_length=255)
    role: RoleLiteral | None = None
    is_active: bool | None = None


class UserRead(ORMModel):
    id: str
    email: EmailStr
    full_name: str
    role: RoleLiteral
    is_active: bool
    created_at: datetime
    updated_at: datetime
"""Authentication request/response schemas."""

from __future__ import annotations

from pydantic import EmailStr, Field

from app.core.constants import MIN_PASSWORD_LENGTH
from app.schemas.common import StrictModel


class LoginRequest(StrictModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=256)


class RegisterRequest(StrictModel):
    """Self-serve account creation request.

    Accounts created via this endpoint are always assigned the ``viewer``
    role. The role is not accepted from the client. Elevating a user to
    ``nurse`` or ``admin`` remains an admin-only operation via
    ``PATCH /api/v1/users/{id}``.
    """

    email: EmailStr
    password: str = Field(min_length=MIN_PASSWORD_LENGTH, max_length=256)
    full_name: str = Field(default="", max_length=255)
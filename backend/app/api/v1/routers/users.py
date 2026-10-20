"""Admin user-management endpoints."""

from __future__ import annotations

from typing import Annotated, Any

from fastapi import APIRouter, Depends, status

from app.api.dependencies import DbDep, require_role
from app.core.constants import Role
from app.models.user import User
from app.schemas.common import Page, PageMeta
from app.schemas.user import UserCreate, UserRead, UserUpdate
from app.services.users import UserService

router = APIRouter(
    prefix="/users",
    tags=["users"],
    dependencies=[Depends(require_role(Role.ADMIN))],
)


@router.get("", response_model=Page[UserRead], summary="List users")
def list_users(
    db: DbDep,
    offset: int = 0,
    limit: int = 100,
) -> Any:
    service = UserService(db)
    items = service.users.list(offset=offset, limit=limit)
    total = service.users.count()
    return Page[UserRead](
        items=[UserRead.model_validate(u) for u in items],
        meta=PageMeta(offset=offset, limit=limit, total=total),
    )


@router.post(
    "",
    response_model=UserRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create user",
)
def create_user(
    payload: UserCreate,
    db: DbDep,
    actor: Annotated[User, Depends(require_role(Role.ADMIN))],
) -> Any:
    service = UserService(db)
    user = service.create(
        email=payload.email,
        password=payload.password,
        full_name=payload.full_name,
        role=payload.role,
        actor_id=actor.id,
    )
    return user


@router.patch("/{user_id}", response_model=UserRead, summary="Update user")
def update_user(
    user_id: str,
    payload: UserUpdate,
    db: DbDep,
    actor: Annotated[User, Depends(require_role(Role.ADMIN))],
) -> Any:
    service = UserService(db)
    return service.update(
        user_id=user_id,
        full_name=payload.full_name,
        role=payload.role,
        is_active=payload.is_active,
        actor_id=actor.id,
    )
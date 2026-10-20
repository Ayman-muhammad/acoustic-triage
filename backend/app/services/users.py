"""User management service (admin scope)."""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.core.constants import AuditAction, Role
from app.core.errors import BadRequestError, ConflictError, NotFoundError
from app.core.logging import request_id_ctx
from app.core.security import hash_password
from app.db.repositories.audit import AuditRepository
from app.db.repositories.users import UserRepository
from app.models.audit_event import AuditEvent
from app.models.user import User


class UserService:
    def __init__(self, session: Session) -> None:
        self.session = session
        self.users = UserRepository(session)
        self.audit = AuditRepository(session)

    def create(
        self,
        *,
        email: str,
        password: str,
        full_name: str,
        role: str,
        actor_id: str,
    ) -> User:
        normalized = email.strip().lower()
        if self.users.by_email(normalized) is not None:
            raise ConflictError("A user with that email already exists")

        if role not in {r.value for r in Role}:
            raise BadRequestError("Invalid role")

        user = User(
            email=normalized,
            full_name=full_name,
            password_hash=hash_password(password),
            role=role,
        )
        self.users.add(user)
        self.session.flush()
        self._audit(AuditAction.USER_CREATED, actor_id, user.id)
        self.session.commit()
        return user

    def update(
        self,
        *,
        user_id: str,
        full_name: str | None,
        role: str | None,
        is_active: bool | None,
        actor_id: str,
    ) -> User:
        user = self.users.get(user_id)
        if user is None:
            raise NotFoundError("User not found")

        if role is not None and role not in {r.value for r in Role}:
            raise BadRequestError("Invalid role")

        if full_name is not None:
            user.full_name = full_name
        if role is not None:
            user.role = role
        if is_active is not None:
            user.is_active = is_active

        self.session.flush()
        self._audit(AuditAction.USER_UPDATED, actor_id, user.id)
        self.session.commit()
        return user

    def _audit(self, action: AuditAction, actor_id: str, target_id: str) -> None:
        self.session.add(
            AuditEvent(
                actor_id=actor_id,
                action=action.value,
                outcome="success",
                target_type="user",
                target_id=target_id,
                request_id=request_id_ctx.get(),
            )
        )
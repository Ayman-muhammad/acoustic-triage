"""User repository."""

from __future__ import annotations

from sqlalchemy import select

from app.db.repositories.base import Repository
from app.models.user import User


class UserRepository(Repository[User]):
    model = User

    def by_email(self, email: str) -> User | None:
        stmt = select(User).where(User.email == email.lower())
        return self.session.scalar(stmt)

    def list_active(self, *, offset: int = 0, limit: int = 100) -> list[User]:
        stmt = (
            select(User)
            .where(User.is_active.is_(True))
            .order_by(User.created_at.desc())
            .offset(offset)
            .limit(limit)
        )
        return list(self.session.scalars(stmt))
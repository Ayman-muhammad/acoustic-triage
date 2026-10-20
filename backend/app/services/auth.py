"""Authentication service.

Owns the transaction boundary for login, logout, refresh, current-user
lookups, and self-serve registration. Every consequential outcome writes an
``AuditEvent``.

Rate limits are read from ``Settings`` at the start of each request so
that tests and CI can raise them without restarting the process. The
limiters themselves are process-local; see ``docs/KNOWN_LIMITATIONS.md``.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

from sqlalchemy import select

from app.core.config import get_settings
from app.core.constants import AuditAction, Role
from app.core.errors import ConflictError, UnauthorizedError
from app.core.logging import request_id_ctx
from app.core.rate_limit import TokenBucketLimiter
from app.core.security import (
    create_access_token,
    generate_refresh_token,
    hash_password,
    hash_refresh_token,
    verify_password,
)
from app.db.repositories.audit import AuditRepository
from app.db.repositories.users import UserRepository
from app.models.audit_event import AuditEvent
from app.models.refresh_token import RefreshToken
from app.models.user import User
from sqlalchemy.orm import Session


logger = logging.getLogger("app.services.auth")


# ---------------------------------------------------------------------------
# Rate limiters
# ---------------------------------------------------------------------------
# Limiters are created lazily on first use with the limits from Settings.
# When Settings change (e.g. in tests via env var), the limiters are
# rebuilt so the new limits take effect. Rebuilding is cheap; correctness
# matters more than micro-optimization here.
_login_limiter: TokenBucketLimiter | None = None
_login_limiter_signature: tuple[int, int] | None = None

_register_limiter: TokenBucketLimiter | None = None
_register_limiter_signature: tuple[int, int] | None = None


def _get_login_limiter() -> TokenBucketLimiter:
    global _login_limiter, _login_limiter_signature
    settings = get_settings()
    signature = (
        settings.login_rate_limit_attempts,
        settings.login_rate_limit_window_seconds,
    )
    if _login_limiter is None or _login_limiter_signature != signature:
        _login_limiter = TokenBucketLimiter(
            capacity=signature[0], refill_seconds=signature[1]
        )
        _login_limiter_signature = signature
    return _login_limiter


def _get_register_limiter() -> TokenBucketLimiter:
    global _register_limiter, _register_limiter_signature
    settings = get_settings()
    signature = (
        settings.register_rate_limit_attempts,
        settings.register_rate_limit_window_seconds,
    )
    if _register_limiter is None or _register_limiter_signature != signature:
        _register_limiter = TokenBucketLimiter(
            capacity=signature[0], refill_seconds=signature[1]
        )
        _register_limiter_signature = signature
    return _register_limiter


def reset_login_limiter() -> None:
    """Test hook. Clears the in-memory login limiter state."""
    global _login_limiter, _login_limiter_signature
    _login_limiter = None
    _login_limiter_signature = None


def reset_register_limiter() -> None:
    """Test hook. Clears the in-memory registration limiter state."""
    global _register_limiter, _register_limiter_signature
    _register_limiter = None
    _register_limiter_signature = None


# ---------------------------------------------------------------------------
# Result types
# ---------------------------------------------------------------------------
@dataclass(frozen=True)
class IssuedTokens:
    access_token: str
    access_expires_at: datetime
    refresh_token: str
    refresh_expires_at: datetime


# ---------------------------------------------------------------------------
# Service
# ---------------------------------------------------------------------------
class AuthService:
    def __init__(self, session: Session) -> None:
        self.session = session
        self.users = UserRepository(session)
        self.audit = AuditRepository(session)

    # ------------------------------------------------------------------
    # Registration
    # ------------------------------------------------------------------
    def register(
        self,
        *,
        email: str,
        password: str,
        full_name: str,
        client_ip: str | None,
    ) -> User:
        rate_key = f"register|{client_ip or 'unknown'}"

        if not _get_register_limiter().allow(rate_key):
            self._record_audit(
                action=AuditAction.AUTH_REGISTER_LOCKED,
                outcome="denied",
                metadata={"email": email.lower(), "reason": "rate_limited"},
            )
            self.session.commit()
            raise UnauthorizedError("Too many registration attempts; try again later")

        email_normalized = email.strip().lower()

        if self.users.by_email(email_normalized) is not None:
            self._record_audit(
                action=AuditAction.AUTH_REGISTER_FAILURE,
                outcome="failure",
                metadata={"email": email_normalized, "reason": "email_exists"},
            )
            self.session.commit()
            raise ConflictError("An account with that email already exists")

        user = User(
            email=email_normalized,
            full_name=full_name,
            password_hash=hash_password(password),
            role=Role.VIEWER.value,
        )
        self.users.add(user)
        self.session.flush()

        self._record_audit(
            action=AuditAction.AUTH_REGISTER_SUCCESS,
            outcome="success",
            user_id=user.id,
            metadata={"email": email_normalized},
        )
        self.session.commit()
        return user

    # ------------------------------------------------------------------
    # Login
    # ------------------------------------------------------------------
    def login(
        self,
        *,
        email: str,
        password: str,
        client_ip: str | None,
    ) -> tuple[User, IssuedTokens]:
        email_normalized = email.strip().lower()
        rate_key = f"{email_normalized}|{client_ip or 'unknown'}"

        if not _get_login_limiter().allow(rate_key):
            self._record_audit(
                action=AuditAction.AUTH_LOGIN_LOCKED,
                outcome="denied",
                metadata={"email": email_normalized},
            )
            self.session.commit()
            raise UnauthorizedError("Too many failed attempts; try again later")

        user = self.users.by_email(email_normalized)

        if user is None:
            verify_password(password, _DUMMY_HASH)
            self._record_audit(
                action=AuditAction.AUTH_LOGIN_FAILURE,
                outcome="failure",
                metadata={"email": email_normalized, "reason": "no_such_user"},
            )
            self.session.commit()
            raise UnauthorizedError("Invalid credentials")

        if not user.is_active:
            verify_password(password, _DUMMY_HASH)
            self._record_audit(
                action=AuditAction.AUTH_LOGIN_FAILURE,
                outcome="failure",
                user_id=user.id,
                metadata={"email": email_normalized, "reason": "inactive"},
            )
            self.session.commit()
            raise UnauthorizedError("Invalid credentials")

        if not verify_password(password, user.password_hash):
            self._record_audit(
                action=AuditAction.AUTH_LOGIN_FAILURE,
                outcome="failure",
                user_id=user.id,
                metadata={"email": email_normalized, "reason": "bad_password"},
            )
            self.session.commit()
            raise UnauthorizedError("Invalid credentials")

        # Successful login resets the key-specific bucket so a legitimate
        # user is not penalized for earlier typos.
        _get_login_limiter().reset(rate_key)

        issued = self._issue_tokens(user)
        self._record_audit(
            action=AuditAction.AUTH_LOGIN_SUCCESS,
            outcome="success",
            user_id=user.id,
        )
        self.session.commit()
        return user, issued

    # ------------------------------------------------------------------
    # Refresh
    # ------------------------------------------------------------------
    def refresh(self, *, refresh_token: str) -> tuple[User, IssuedTokens]:
        token_hash = hash_refresh_token(refresh_token)
        row = self.session.scalar(
            select(RefreshToken).where(RefreshToken.token_hash == token_hash)
        )

        if row is None:
            self._record_audit(
                action=AuditAction.AUTH_REFRESH_INVALID,
                outcome="failure",
                metadata={"reason": "not_found"},
            )
            self.session.commit()
            raise UnauthorizedError("Invalid refresh token")

        now = datetime.now(tz=UTC)

        if row.revoked_at is not None:
            self._revoke_all_for_user(row.user_id, reason="replay_detected")
            self._record_audit(
                action=AuditAction.AUTH_REFRESH_REPLAY,
                outcome="denied",
                user_id=row.user_id,
                metadata={"token_id": row.id},
            )
            self.session.commit()
            raise UnauthorizedError("Invalid refresh token")

        if row.expires_at <= now:
            row.revoked_at = now
            self._record_audit(
                action=AuditAction.AUTH_REFRESH_INVALID,
                outcome="failure",
                user_id=row.user_id,
                metadata={"reason": "expired", "token_id": row.id},
            )
            self.session.commit()
            raise UnauthorizedError("Invalid refresh token")

        user = self.users.get(row.user_id)
        if user is None or not user.is_active:
            row.revoked_at = now
            self._record_audit(
                action=AuditAction.AUTH_REFRESH_INVALID,
                outcome="failure",
                user_id=row.user_id,
                metadata={"reason": "user_inactive"},
            )
            self.session.commit()
            raise UnauthorizedError("Invalid refresh token")

        issued = self._issue_tokens(user)
        new_hash = hash_refresh_token(issued.refresh_token)
        new_row = self.session.scalar(
            select(RefreshToken).where(RefreshToken.token_hash == new_hash)
        )
        row.revoked_at = now
        if new_row is not None:
            row.replaced_by = new_row.id

        self._record_audit(
            action=AuditAction.AUTH_REFRESH_SUCCESS,
            outcome="success",
            user_id=user.id,
            metadata={
                "old_token_id": row.id,
                "new_token_id": new_row.id if new_row else None,
            },
        )
        self.session.commit()
        return user, issued

    # ------------------------------------------------------------------
    # Logout
    # ------------------------------------------------------------------
    def logout(self, *, refresh_token: str | None, user_id: str | None) -> None:
        now = datetime.now(tz=UTC)

        if refresh_token:
            token_hash = hash_refresh_token(refresh_token)
            row = self.session.scalar(
                select(RefreshToken).where(RefreshToken.token_hash == token_hash)
            )
            if row is not None and row.revoked_at is None:
                row.revoked_at = now

        if user_id:
            self._record_audit(
                action=AuditAction.AUTH_LOGOUT,
                outcome="success",
                user_id=user_id,
            )
        self.session.commit()

    # ------------------------------------------------------------------
    # Current user
    # ------------------------------------------------------------------
    def get_user(self, user_id: str) -> User:
        user = self.users.get(user_id)
        if user is None or not user.is_active:
            raise UnauthorizedError("Account is not active")
        return user

    # ------------------------------------------------------------------
    # Internals
    # ------------------------------------------------------------------
    def _issue_tokens(self, user: User) -> IssuedTokens:
        settings = get_settings()

        access_token, access_expires_at = create_access_token(
            user_id=user.id, role=user.role
        )

        raw_refresh = generate_refresh_token()
        refresh_expires_at = datetime.now(tz=UTC) + timedelta(
            days=settings.refresh_token_expire_days
        )
        row = RefreshToken(
            user_id=user.id,
            token_hash=hash_refresh_token(raw_refresh),
            expires_at=refresh_expires_at,
        )
        self.session.add(row)
        self.session.flush()

        return IssuedTokens(
            access_token=access_token,
            access_expires_at=access_expires_at,
            refresh_token=raw_refresh,
            refresh_expires_at=refresh_expires_at,
        )

    def _revoke_all_for_user(self, user_id: str, *, reason: str) -> None:
        now = datetime.now(tz=UTC)
        rows = self.session.scalars(
            select(RefreshToken).where(
                RefreshToken.user_id == user_id,
                RefreshToken.revoked_at.is_(None),
            )
        )
        for row in rows:
            row.revoked_at = now
        logger.warning(
            "revoked_all_refresh_tokens",
            extra={"event": "auth.refresh.revoke_all", "user_id": user_id},
        )

    def _record_audit(
        self,
        *,
        action: AuditAction,
        outcome: str,
        user_id: str | None = None,
        metadata: dict | None = None,
    ) -> None:
        self.session.add(
            AuditEvent(
                actor_id=user_id,
                action=action.value,
                outcome=outcome,
                target_type="user" if user_id else None,
                target_id=user_id,
                request_id=request_id_ctx.get(),
                metadata_json=metadata,
            )
        )


_DUMMY_HASH = "$argon2id$v=19$m=65536,t=3,p=4$" + "A" * 22 + "$" + "A" * 43
"""Authentication endpoints.

Cookie attributes
-----------------
``access_token`` and ``refresh_token`` are HttpOnly, ``SameSite=Lax``, and
``Secure`` in production. ``csrf_token`` is intentionally NOT HttpOnly so
that the browser dashboard can read it and echo it in the ``X-CSRF-Token``
header on state-changing requests. This is the standard double-submit cookie
pattern.
"""

from __future__ import annotations

from typing import Annotated, Any

from fastapi import APIRouter, Cookie, Depends, Request, Response, status

from app.api.dependencies import DbDep, SettingsDep, get_client_ip, get_current_user
from app.core.constants import ACCESS_COOKIE, CSRF_COOKIE, REFRESH_COOKIE
from app.core.errors import UnauthorizedError
from app.core.security import generate_csrf_token
from app.models.user import User
from app.schemas.auth import LoginRequest, RegisterRequest
from app.schemas.user import UserRead
from app.services.auth import AuthService

router = APIRouter(prefix="/auth", tags=["auth"])


def _cookie_secure(settings: SettingsDep) -> bool:
    return settings.is_production


def _set_session_cookies(
    response: Response,
    *,
    settings: SettingsDep,
    access_token: str,
    refresh_token: str,
    access_max_age: int,
    refresh_max_age: int,
) -> None:
    secure = _cookie_secure(settings)
    response.set_cookie(
        key=ACCESS_COOKIE,
        value=access_token,
        max_age=access_max_age,
        httponly=True,
        secure=secure,
        samesite="lax",
        path="/",
    )
    response.set_cookie(
        key=REFRESH_COOKIE,
        value=refresh_token,
        max_age=refresh_max_age,
        httponly=True,
        secure=secure,
        samesite="lax",
        path="/",
    )
    response.set_cookie(
        key=CSRF_COOKIE,
        value=generate_csrf_token(),
        max_age=refresh_max_age,
        httponly=False,
        secure=secure,
        samesite="lax",
        path="/",
    )


def _clear_session_cookies(response: Response, settings: SettingsDep) -> None:
    secure = _cookie_secure(settings)
    for name in (ACCESS_COOKIE, REFRESH_COOKIE, CSRF_COOKIE):
        response.delete_cookie(
            key=name,
            path="/",
            secure=secure,
            httponly=name != CSRF_COOKIE,
            samesite="lax",
        )


def _optional_current_user(
    db: DbDep,
    access_token: Annotated[str | None, Cookie(alias=ACCESS_COOKIE)] = None,
) -> User | None:
    if not access_token:
        return None
    try:
        return get_current_user(db, access_token=access_token, authorization=None)
    except UnauthorizedError:
        return None


OptionalCurrentUser = Annotated[User | None, Depends(_optional_current_user)]


@router.post(
    "/register",
    response_model=UserRead,
    status_code=status.HTTP_201_CREATED,
    summary="Self-serve account registration",
)
def register(
    payload: RegisterRequest,
    request: Request,
    db: DbDep,
) -> Any:
    """Register a new account.

    The new account is always assigned the ``viewer`` role. Promoting it to
    ``nurse`` or ``admin`` requires an existing admin. The endpoint does not
    issue a session; the client must log in explicitly after registration.

    Rate limited per client IP to 3 attempts per 15 minutes.
    """
    service = AuthService(db)
    user = service.register(
        email=payload.email,
        password=payload.password,
        full_name=payload.full_name,
        client_ip=get_client_ip(request),
    )
    return user


@router.post("/login", response_model=UserRead, summary="Authenticate")
def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: DbDep,
    settings: SettingsDep,
) -> Any:
    service = AuthService(db)
    user, issued = service.login(
        email=payload.email,
        password=payload.password,
        client_ip=get_client_ip(request),
    )

    _set_session_cookies(
        response,
        settings=settings,
        access_token=issued.access_token,
        refresh_token=issued.refresh_token,
        access_max_age=settings.access_token_expire_minutes * 60,
        refresh_max_age=settings.refresh_token_expire_days * 24 * 60 * 60,
    )
    return user


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    response: Response,
    db: DbDep,
    settings: SettingsDep,
    current: OptionalCurrentUser,
    refresh_token: Annotated[str | None, Cookie(alias=REFRESH_COOKIE)] = None,
) -> Response:
    service = AuthService(db)
    service.logout(
        refresh_token=refresh_token,
        user_id=current.id if current else None,
    )
    _clear_session_cookies(response, settings)
    response.status_code = status.HTTP_204_NO_CONTENT
    return response


@router.post("/refresh", response_model=UserRead, summary="Rotate refresh token")
def refresh(
    response: Response,
    db: DbDep,
    settings: SettingsDep,
    refresh_token: Annotated[str | None, Cookie(alias=REFRESH_COOKIE)] = None,
) -> Any:
    if not refresh_token:
        raise UnauthorizedError("No refresh token")

    service = AuthService(db)
    user, issued = service.refresh(refresh_token=refresh_token)

    _set_session_cookies(
        response,
        settings=settings,
        access_token=issued.access_token,
        refresh_token=issued.refresh_token,
        access_max_age=settings.access_token_expire_minutes * 60,
        refresh_max_age=settings.refresh_token_expire_days * 24 * 60 * 60,
    )
    return user


@router.get("/me", response_model=UserRead, summary="Current user")
def me(current: Annotated[User, Depends(get_current_user)]) -> Any:
    return current
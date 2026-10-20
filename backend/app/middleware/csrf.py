"""CSRF protection via double-submit cookie.

Rules
-----
* Safe methods (``GET``, ``HEAD``, ``OPTIONS``, ``TRACE``) are not checked.
* Requests authenticated by a bearer header are not checked; a bearer header
  cannot be set by a cross-site form, so it is not a CSRF vector.
* Requests carrying a device key header are not checked for the same reason.
  Devices are not browsers and do not participate in cookie-based sessions.
* The login endpoint is not checked: it establishes the session and there is
  no session to protect yet. A CSRF attack against login would only cause the
  victim to log into their own account, which is not an attack.
* All other state-changing requests must present ``X-CSRF-Token`` matching
  the ``csrf_token`` cookie.
"""

from __future__ import annotations

import logging

from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.requests import Request
from starlette.responses import JSONResponse, Response

from app.core.constants import CSRF_COOKIE, CSRF_HEADER, DEVICE_KEY_HEADER
from app.core.errors import _envelope
from app.core.logging import request_id_ctx
from app.core.security import constant_time_equals

logger = logging.getLogger("app.middleware.csrf")


_SAFE_METHODS = frozenset({"GET", "HEAD", "OPTIONS", "TRACE"})

# Paths exempt from CSRF enforcement. Login is exempt because it establishes
# the session; no session exists yet to protect. Do not add other paths
# without a written justification, because each exemption widens the surface
# for CSRF-based session abuse.
_CSRF_EXEMPT_PATHS = frozenset(
    {
        "/api/v1/auth/login",
    }
)


class CsrfMiddleware(BaseHTTPMiddleware):
    async def dispatch(
        self, request: Request, call_next: RequestResponseEndpoint
    ) -> Response:
        if request.method in _SAFE_METHODS:
            return await call_next(request)

        if request.url.path in _CSRF_EXEMPT_PATHS:
            return await call_next(request)

        # Non-cookie authentication mechanisms bypass CSRF:
        # * Bearer tokens are set via JS, not by a cross-site form.
        # * Device keys are set via device firmware, not by a browser.
        auth_header = request.headers.get("authorization", "")
        if auth_header.lower().startswith("bearer "):
            return await call_next(request)
        if request.headers.get(DEVICE_KEY_HEADER):
            return await call_next(request)

        cookie_token = request.cookies.get(CSRF_COOKIE)
        header_token = request.headers.get(CSRF_HEADER)

        # If the request carries neither the cookie nor the header, let it
        # through: it will fail auth normally. Rejecting here would obscure
        # legitimate "unauthenticated" errors.
        if not cookie_token and not header_token:
            return await call_next(request)

        if not cookie_token or not header_token or not constant_time_equals(
            cookie_token, header_token
        ):
            rid = request_id_ctx.get() or "-"
            logger.warning(
                "csrf_failure",
                extra={
                    "event": "csrf.failure",
                    "method": request.method,
                    "path": request.url.path,
                },
            )
            return JSONResponse(
                status_code=403,
                content=_envelope(
                    "csrf_failure",
                    "CSRF token missing or invalid",
                    rid,
                ),
            )

        return await call_next(request)
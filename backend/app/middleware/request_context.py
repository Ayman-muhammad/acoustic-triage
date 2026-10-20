"""Attach a request id to every request and echo it back in the response.

The id is placed in a context variable so that logging and exception handlers
can retrieve it without threading it through every function.

Client-supplied ids are honored only when they are short ASCII tokens;
anything else is replaced with a fresh UUID so a malicious client cannot
inject log fields or spoof correlation ids.
"""

from __future__ import annotations

import re
import uuid

from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.requests import Request
from starlette.responses import Response

from app.core.constants import REQUEST_ID_HEADER
from app.core.logging import request_id_ctx

_SAFE_ID = re.compile(r"^[A-Za-z0-9._-]{1,128}$")


def _new_request_id(incoming: str | None) -> str:
    if incoming and _SAFE_ID.match(incoming):
        return incoming
    return uuid.uuid4().hex


class RequestContextMiddleware(BaseHTTPMiddleware):
    async def dispatch(
        self, request: Request, call_next: RequestResponseEndpoint
    ) -> Response:
        rid = _new_request_id(request.headers.get(REQUEST_ID_HEADER))
        token = request_id_ctx.set(rid)
        try:
            response = await call_next(request)
        except Exception:
            request_id_ctx.reset(token)
            raise
        response.headers[REQUEST_ID_HEADER] = rid
        request_id_ctx.reset(token)
        return response
"""One JSON line per request, with the request id that the gateway sends."""

import json
import logging
import sys
import time
from uuid import uuid4

from fastapi import Request

logger = logging.getLogger("catalog")


def configure_logging() -> None:
    # Without a handler, Python drops "info" lines. That is why these logs never showed before.
    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(logging.Formatter("%(message)s"))
    logger.handlers = [handler]
    logger.setLevel(logging.INFO)
    logger.propagate = False


async def log_request(request: Request, call_next):
    request_id = (request.headers.get("x-request-id") or "").strip()[:128] or str(uuid4())
    started = time.perf_counter()
    status = 500
    try:
        response = await call_next(request)
        status = response.status_code
        response.headers["X-Request-Id"] = request_id
        return response
    finally:
        logger.info(
            json.dumps(
                {
                    "service": "catalog",
                    "requestId": request_id,
                    "method": request.method,
                    "path": request.url.path,
                    "status": status,
                    "durationMs": round((time.perf_counter() - started) * 1000, 2),
                }
            )
        )

"""Gives errors the same { "message": ... } shape as the other services."""

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import OperationalError
from sqlalchemy.exc import TimeoutError as PoolTimeoutError
from starlette.exceptions import HTTPException

from .observability import logger


def add_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(HTTPException)
    async def http_error(_: Request, error: HTTPException):
        body = error.detail if isinstance(error.detail, dict) else {"message": error.detail}
        return JSONResponse(body, status_code=error.status_code)

    @app.exception_handler(RequestValidationError)
    async def not_valid(_: Request, error: RequestValidationError):
        first = error.errors()[0]
        field = str(first["loc"][-1])
        return JSONResponse({"message": f"{field}: {first['msg']}"}, status_code=422)

    @app.exception_handler(OperationalError)
    @app.exception_handler(PoolTimeoutError)
    async def database_down(_: Request, error: Exception):
        # 503 tells the gateway that trying again later may help.
        logger.error("database unavailable: %s", str(error).splitlines()[0])
        return JSONResponse(
            {"message": "The database is not answering. Please try again."}, status_code=503
        )

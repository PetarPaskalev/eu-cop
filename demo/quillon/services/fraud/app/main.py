from __future__ import annotations

import structlog
from fastapi import FastAPI
from fastapi.responses import JSONResponse

from .db import close_pool, init_pool
from .errors import DomainError, NotFound
from .routers import alerts, rules, cases

log = structlog.get_logger("fraud")

app = FastAPI(title="quillon-fraud", version="1", docs_url=None, redoc_url=None)
app.include_router(alerts.router)
app.include_router(rules.router)
app.include_router(cases.router)


@app.on_event("startup")
async def _startup() -> None:
    await init_pool()
    log.info("started", service="fraud")


@app.on_event("shutdown")
async def _shutdown() -> None:
    await close_pool()


@app.exception_handler(NotFound)
async def _not_found(_, exc: NotFound) -> JSONResponse:
    return JSONResponse(status_code=404, content={"type": "about:blank", "title": "Not found", "code": "not_found", "detail": str(exc)})


@app.exception_handler(DomainError)
async def _domain(_, exc: DomainError) -> JSONResponse:
    return JSONResponse(status_code=422, content={"type": "about:blank", "title": "Unprocessable", "code": exc.code, "detail": exc.detail})


@app.get("/healthz")
async def healthz() -> dict[str, str]:
    return {"status": "ok"}

from __future__ import annotations

from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Query
from pydantic import BaseModel

from ..errors import DomainError, NotFound
from ..models.rate import Rate, RateCreate, RatePatch
from ..repo import rate as repo
from ..settings import settings

router = APIRouter(prefix="/v1/rates", tags=["rates"])


@router.get("", response_model=list[Rate])
async def list_rates(
    limit: int = Query(50, ge=1),
    offset: int = Query(0, ge=0),
    source: Literal["ecb", "provider_a", "provider_b"] | None = None,
) -> list[Rate]:
    return await repo.list_rates(limit=min(limit, settings.page_size_max), offset=offset, source=source)


@router.get("/{ident}", response_model=Rate)
async def get_rate(ident: UUID) -> Rate:
    row = await repo.get_rate(ident)
    if row is None:
        raise NotFound("rate", str(ident))
    return row


@router.post("", response_model=Rate, status_code=201)
async def create_rate(body: RateCreate) -> Rate:
    return await repo.insert_rate(body)


@router.patch("/{ident}", response_model=Rate)
async def update_rate(ident: UUID, body: RatePatch) -> Rate:
    row = await repo.update_rate(ident, body)
    if row is None:
        raise NotFound("rate", str(ident))
    return row

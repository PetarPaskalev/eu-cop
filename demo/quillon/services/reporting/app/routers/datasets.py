from __future__ import annotations

from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Query
from pydantic import BaseModel

from ..errors import DomainError, NotFound
from ..models.dataset import Dataset, DatasetCreate, DatasetPatch, DatasetStatus, assert_transition
from ..repo import dataset as repo
from ..settings import settings

router = APIRouter(prefix="/v1/datasets", tags=["datasets"])


@router.get("", response_model=list[Dataset])
async def list_datasets(
    limit: int = Query(50, ge=1),
    offset: int = Query(0, ge=0),
    status: Literal["fresh", "stale", "failed"] | None = None,
) -> list[Dataset]:
    return await repo.list_datasets(limit=min(limit, settings.page_size_max), offset=offset, status=status)


@router.get("/{ident}", response_model=Dataset)
async def get_dataset(ident: UUID) -> Dataset:
    row = await repo.get_dataset(ident)
    if row is None:
        raise NotFound("dataset", str(ident))
    return row


@router.post("", response_model=Dataset, status_code=201)
async def create_dataset(body: DatasetCreate) -> Dataset:
    return await repo.insert_dataset(body)


@router.patch("/{ident}", response_model=Dataset)
async def update_dataset(ident: UUID, body: DatasetPatch) -> Dataset:
    row = await repo.update_dataset(ident, body)
    if row is None:
        raise NotFound("dataset", str(ident))
    return row
class TransitionIn(BaseModel):
    to: DatasetStatus


@router.post("/{ident}/transitions", response_model=Dataset)
async def transition_dataset(ident: UUID, body: TransitionIn) -> Dataset:
    current = await repo.get_dataset(ident)
    if current is None:
        raise NotFound("dataset", str(ident))
    assert_transition(current.status, body.to)
    updated = await repo.set_status(ident, current.status, body.to)
    if updated is None:
        raise DomainError("status_conflict", "status changed concurrently, reload and retry")
    return updated

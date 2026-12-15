from __future__ import annotations

from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Query
from pydantic import BaseModel

from ..errors import DomainError, NotFound
from ..models.annual_statement import AnnualStatement, AnnualStatementCreate, AnnualStatementPatch, AnnualStatementStatus, assert_transition
from ..repo import annual_statement as repo
from ..settings import settings

router = APIRouter(prefix="/v1/annual-statements", tags=["annual-statements"])


@router.get("", response_model=list[AnnualStatement])
async def list_annual_statements(
    limit: int = Query(50, ge=1),
    offset: int = Query(0, ge=0),
    profile_id: UUID | None = None,
    status: Literal["pending", "generated", "delivered"] | None = None,
) -> list[AnnualStatement]:
    return await repo.list_annual_statements(limit=min(limit, settings.page_size_max), offset=offset, profile_id=profile_id, status=status)


@router.get("/{ident}", response_model=AnnualStatement)
async def get_annual_statement(ident: UUID) -> AnnualStatement:
    row = await repo.get_annual_statement(ident)
    if row is None:
        raise NotFound("annual-statement", str(ident))
    return row


@router.post("", response_model=AnnualStatement, status_code=201)
async def create_annual_statement(body: AnnualStatementCreate) -> AnnualStatement:
    return await repo.insert_annual_statement(body)


@router.patch("/{ident}", response_model=AnnualStatement)
async def update_annual_statement(ident: UUID, body: AnnualStatementPatch) -> AnnualStatement:
    row = await repo.update_annual_statement(ident, body)
    if row is None:
        raise NotFound("annual-statement", str(ident))
    return row
class TransitionIn(BaseModel):
    to: AnnualStatementStatus


@router.post("/{ident}/transitions", response_model=AnnualStatement)
async def transition_annual_statement(ident: UUID, body: TransitionIn) -> AnnualStatement:
    current = await repo.get_annual_statement(ident)
    if current is None:
        raise NotFound("annual-statement", str(ident))
    assert_transition(current.status, body.to)
    updated = await repo.set_status(ident, current.status, body.to)
    if updated is None:
        raise DomainError("status_conflict", "status changed concurrently, reload and retry")
    return updated

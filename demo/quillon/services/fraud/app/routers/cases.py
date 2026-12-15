from __future__ import annotations

from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Query
from pydantic import BaseModel

from ..errors import DomainError, NotFound
from ..models.case import Case, CaseCreate, CasePatch, CaseStatus, assert_transition
from ..repo import case as repo
from ..settings import settings

router = APIRouter(prefix="/v1/cases", tags=["cases"])


@router.get("", response_model=list[Case])
async def list_cases(
    limit: int = Query(50, ge=1),
    offset: int = Query(0, ge=0),
    alert_id: UUID | None = None,
    opened_by: UUID | None = None,
    status: Literal["open", "pending_info", "closed"] | None = None,
) -> list[Case]:
    return await repo.list_cases(limit=min(limit, settings.page_size_max), offset=offset, alert_id=alert_id, opened_by=opened_by, status=status)


@router.get("/{ident}", response_model=Case)
async def get_case(ident: UUID) -> Case:
    row = await repo.get_case(ident)
    if row is None:
        raise NotFound("case", str(ident))
    return row


@router.post("", response_model=Case, status_code=201)
async def create_case(body: CaseCreate) -> Case:
    return await repo.insert_case(body)


@router.patch("/{ident}", response_model=Case)
async def update_case(ident: UUID, body: CasePatch) -> Case:
    row = await repo.update_case(ident, body)
    if row is None:
        raise NotFound("case", str(ident))
    return row
class TransitionIn(BaseModel):
    to: CaseStatus


@router.post("/{ident}/transitions", response_model=Case)
async def transition_case(ident: UUID, body: TransitionIn) -> Case:
    current = await repo.get_case(ident)
    if current is None:
        raise NotFound("case", str(ident))
    assert_transition(current.status, body.to)
    updated = await repo.set_status(ident, current.status, body.to)
    if updated is None:
        raise DomainError("status_conflict", "status changed concurrently, reload and retry")
    return updated

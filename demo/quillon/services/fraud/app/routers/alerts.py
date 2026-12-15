from __future__ import annotations

from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Query
from pydantic import BaseModel

from ..errors import DomainError, NotFound
from ..models.alert import Alert, AlertCreate, AlertPatch, AlertStatus, assert_transition
from ..repo import alert as repo
from ..settings import settings

router = APIRouter(prefix="/v1/alerts", tags=["alerts"])


@router.get("", response_model=list[Alert])
async def list_alerts(
    limit: int = Query(50, ge=1),
    offset: int = Query(0, ge=0),
    transaction_id: UUID | None = None,
    rule_id: UUID | None = None,
    severity: Literal["low", "medium", "high"] | None = None,
    status: Literal["open", "investigating", "dismissed", "escalated"] | None = None,
) -> list[Alert]:
    return await repo.list_alerts(limit=min(limit, settings.page_size_max), offset=offset, transaction_id=transaction_id, rule_id=rule_id, severity=severity, status=status)


@router.get("/{ident}", response_model=Alert)
async def get_alert(ident: UUID) -> Alert:
    row = await repo.get_alert(ident)
    if row is None:
        raise NotFound("alert", str(ident))
    return row


@router.post("", response_model=Alert, status_code=201)
async def create_alert(body: AlertCreate) -> Alert:
    return await repo.insert_alert(body)


@router.patch("/{ident}", response_model=Alert)
async def update_alert(ident: UUID, body: AlertPatch) -> Alert:
    row = await repo.update_alert(ident, body)
    if row is None:
        raise NotFound("alert", str(ident))
    return row
class TransitionIn(BaseModel):
    to: AlertStatus


@router.post("/{ident}/transitions", response_model=Alert)
async def transition_alert(ident: UUID, body: TransitionIn) -> Alert:
    current = await repo.get_alert(ident)
    if current is None:
        raise NotFound("alert", str(ident))
    assert_transition(current.status, body.to)
    updated = await repo.set_status(ident, current.status, body.to)
    if updated is None:
        raise DomainError("status_conflict", "status changed concurrently, reload and retry")
    return updated

from __future__ import annotations

from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Query
from pydantic import BaseModel

from ..errors import DomainError, NotFound
from ..models.rule import Rule, RuleCreate, RulePatch
from ..repo import rule as repo
from ..settings import settings

router = APIRouter(prefix="/v1/rules", tags=["rules"])


@router.get("", response_model=list[Rule])
async def list_rules(
    limit: int = Query(50, ge=1),
    offset: int = Query(0, ge=0),

) -> list[Rule]:
    return await repo.list_rules(limit=min(limit, settings.page_size_max), offset=offset)


@router.get("/{ident}", response_model=Rule)
async def get_rule(ident: UUID) -> Rule:
    row = await repo.get_rule(ident)
    if row is None:
        raise NotFound("rule", str(ident))
    return row


@router.post("", response_model=Rule, status_code=201)
async def create_rule(body: RuleCreate) -> Rule:
    return await repo.insert_rule(body)


@router.patch("/{ident}", response_model=Rule)
async def update_rule(ident: UUID, body: RulePatch) -> Rule:
    row = await repo.update_rule(ident, body)
    if row is None:
        raise NotFound("rule", str(ident))
    return row

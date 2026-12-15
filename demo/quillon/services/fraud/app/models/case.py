from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator

from ..errors import DomainError

CaseStatus = Literal["open", "pending_info", "closed"]


class CaseCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    alert_id: UUID
    opened_by: UUID
    summary: str


class CasePatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    summary: str | None = None


class Case(CaseCreate):
    model_config = ConfigDict(extra="ignore")

    id: UUID
    status: CaseStatus
    created_at: datetime
    updated_at: datetime

TRANSITIONS: dict[str, tuple[str, ...]] = {
    "open": ("pending_info", "closed"),
    "pending_info": ("closed",),
    "closed": (),
}
def assert_transition(current: str, target: str) -> None:
    if current == target:
        return
    if target not in TRANSITIONS[current]:
        raise DomainError("invalid_transition", f"case: {current} -> {target} is not allowed")

from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator

from ..errors import DomainError

AnnualStatementStatus = Literal["pending", "generated", "delivered"]


class AnnualStatementCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    profile_id: UUID
    tax_year: int
    interest_cents: int = Field(ge=0)
    withheld_cents: int = Field(ge=0)
    currency: str = Field(pattern="^[A-Z]{3}$")
    generated_at: datetime | None = None


class AnnualStatementPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    tax_year: int | None = None
    interest_cents: int | None = None
    withheld_cents: int | None = None
    generated_at: datetime | None = None


class AnnualStatement(AnnualStatementCreate):
    model_config = ConfigDict(extra="ignore")

    id: UUID
    status: AnnualStatementStatus
    created_at: datetime
    updated_at: datetime

TRANSITIONS: dict[str, tuple[str, ...]] = {
    "pending": ("generated", "delivered"),
    "generated": ("delivered",),
    "delivered": (),
}
def assert_transition(current: str, target: str) -> None:
    if current == target:
        return
    if target not in TRANSITIONS[current]:
        raise DomainError("invalid_transition", f"annual-statement: {current} -> {target} is not allowed")

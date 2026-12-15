from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator

from ..errors import DomainError

AlertStatus = Literal["open", "investigating", "dismissed", "escalated"]


class AlertCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    transaction_id: UUID
    rule_id: UUID
    severity: Literal["low", "medium", "high"]
    raised_at: datetime
    analyst_id: UUID | None = None


class AlertPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    severity: Literal["low", "medium", "high"] | None = None
    raised_at: datetime | None = None
    analyst_id: UUID | None = None


class Alert(AlertCreate):
    model_config = ConfigDict(extra="ignore")

    id: UUID
    status: AlertStatus
    created_at: datetime
    updated_at: datetime

TRANSITIONS: dict[str, tuple[str, ...]] = {
    "open": ("investigating", "dismissed", "escalated"),
    "investigating": ("dismissed", "escalated"),
    "dismissed": (),
    "escalated": (),
}
def assert_transition(current: str, target: str) -> None:
    if current == target:
        return
    if target not in TRANSITIONS[current]:
        raise DomainError("invalid_transition", f"alert: {current} -> {target} is not allowed")

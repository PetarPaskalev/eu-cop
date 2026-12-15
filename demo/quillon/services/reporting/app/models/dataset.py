from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator

from ..errors import DomainError

DatasetStatus = Literal["fresh", "stale", "failed"]


class DatasetCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(max_length=80)
    owner_team: str = Field(max_length=60)
    refresh_cron: str = Field(max_length=40)
    row_count: int


class DatasetPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str | None = None
    owner_team: str | None = None
    refresh_cron: str | None = None
    row_count: int | None = None


class Dataset(DatasetCreate):
    model_config = ConfigDict(extra="ignore")

    id: UUID
    status: DatasetStatus
    created_at: datetime
    updated_at: datetime

TRANSITIONS: dict[str, tuple[str, ...]] = {
    "fresh": ("stale", "failed"),
    "stale": ("failed",),
    "failed": (),
}
def assert_transition(current: str, target: str) -> None:
    if current == target:
        return
    if target not in TRANSITIONS[current]:
        raise DomainError("invalid_transition", f"dataset: {current} -> {target} is not allowed")

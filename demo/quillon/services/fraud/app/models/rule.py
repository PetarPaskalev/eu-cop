from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator

from ..errors import DomainError



class RuleCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    code: str = Field(max_length=40)
    description: str
    expression: str
    enabled: bool
    version: int


class RulePatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    description: str | None = None
    expression: str | None = None
    enabled: bool | None = None


class Rule(RuleCreate):
    model_config = ConfigDict(extra="ignore")

    id: UUID
    created_at: datetime
    updated_at: datetime

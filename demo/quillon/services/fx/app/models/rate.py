from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator

from ..errors import DomainError



class RateCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    base: str = Field(pattern="^[A-Z]{3}$")
    quote: str = Field(pattern="^[A-Z]{3}$")
    mid: Decimal
    source: Literal["ecb", "provider_a", "provider_b"]
    as_of: datetime


class RatePatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    base: str | None = None
    quote: str | None = None
    mid: Decimal | None = None
    source: Literal["ecb", "provider_a", "provider_b"] | None = None
    as_of: datetime | None = None


class Rate(RateCreate):
    model_config = ConfigDict(extra="ignore")

    id: UUID
    created_at: datetime
    updated_at: datetime

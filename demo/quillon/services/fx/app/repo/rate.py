from __future__ import annotations

import json
from typing import Any
from uuid import UUID

from ..db import connection
from ..models.rate import Rate, RateCreate, RatePatch

COLUMNS = "id, base, quote, mid, source, as_of, created_at, updated_at"
UPDATABLE = frozenset({"base", "quote", "mid", "source", "as_of"})


def _row(record: Any) -> Rate:
    return Rate.model_validate(dict(record))


async def list_rates(*, limit: int = 50, offset: int = 0, **filters: Any) -> list[Rate]:
    where = ["deleted_at is null"]
    args: list[Any] = []
    for key, value in filters.items():
        if value is None:
            continue
        args.append(value)
        where.append(f"{key} = ${len(args)}")
    args += [limit, offset]
    sql = f"select {COLUMNS} from rates where {' and '.join(where)} order by created_at desc, id desc limit ${len(args) - 1} offset ${len(args)}"
    async with connection() as conn:
        return [_row(r) for r in await conn.fetch(sql, *args)]


async def get_rate(ident: UUID) -> Rate | None:
    async with connection() as conn:
        r = await conn.fetchrow(f"select {COLUMNS} from rates where id = $1 and deleted_at is null", ident)
    return _row(r) if r else None


async def insert_rate(data: RateCreate) -> Rate:
    payload = data.model_dump()
    values = [json.dumps(v) if isinstance(v, (dict, list)) else v for v in (payload[k] for k in ("base", "quote", "mid", "source", "as_of"))]
    placeholders = ", ".join(f"${i + 1}" for i in range(len(values)))
    async with connection() as conn:
        r = await conn.fetchrow(
            f"insert into rates (base, quote, mid, source, as_of) values ({placeholders}) returning {COLUMNS}", *values
        )
    return _row(r)


async def update_rate(ident: UUID, patch: RatePatch) -> Rate | None:
    changes = {k: v for k, v in patch.model_dump(exclude_unset=True).items() if k in UPDATABLE}
    if not changes:
        return await get_rate(ident)
    sets = ", ".join(f"{k} = ${i + 2}" for i, k in enumerate(changes))
    async with connection() as conn:
        r = await conn.fetchrow(
            f"update rates set {sets}, updated_at = now() where id = $1 and deleted_at is null returning {COLUMNS}",
            ident,
            *changes.values(),
        )
    return _row(r) if r else None

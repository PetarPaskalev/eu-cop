from __future__ import annotations

import json
from typing import Any
from uuid import UUID

from ..db import connection
from ..models.case import Case, CaseCreate, CasePatch

COLUMNS = "id, alert_id, opened_by, summary, status, created_at, updated_at"
UPDATABLE = frozenset({"summary"})


def _row(record: Any) -> Case:
    return Case.model_validate(dict(record))


async def list_cases(*, limit: int = 50, offset: int = 0, **filters: Any) -> list[Case]:
    where = ["deleted_at is null"]
    args: list[Any] = []
    for key, value in filters.items():
        if value is None:
            continue
        args.append(value)
        where.append(f"{key} = ${len(args)}")
    args += [limit, offset]
    sql = f"select {COLUMNS} from cases where {' and '.join(where)} order by created_at desc, id desc limit ${len(args) - 1} offset ${len(args)}"
    async with connection() as conn:
        return [_row(r) for r in await conn.fetch(sql, *args)]


async def get_case(ident: UUID) -> Case | None:
    async with connection() as conn:
        r = await conn.fetchrow(f"select {COLUMNS} from cases where id = $1 and deleted_at is null", ident)
    return _row(r) if r else None


async def insert_case(data: CaseCreate) -> Case:
    payload = data.model_dump()
    values = [json.dumps(v) if isinstance(v, (dict, list)) else v for v in (payload[k] for k in ("alert_id", "opened_by", "summary"))]
    placeholders = ", ".join(f"${i + 1}" for i in range(len(values)))
    async with connection() as conn:
        r = await conn.fetchrow(
            f"insert into cases (alert_id, opened_by, summary) values ({placeholders}) returning {COLUMNS}", *values
        )
    return _row(r)


async def update_case(ident: UUID, patch: CasePatch) -> Case | None:
    changes = {k: v for k, v in patch.model_dump(exclude_unset=True).items() if k in UPDATABLE}
    if not changes:
        return await get_case(ident)
    sets = ", ".join(f"{k} = ${i + 2}" for i, k in enumerate(changes))
    async with connection() as conn:
        r = await conn.fetchrow(
            f"update cases set {sets}, updated_at = now() where id = $1 and deleted_at is null returning {COLUMNS}",
            ident,
            *changes.values(),
        )
    return _row(r) if r else None
async def set_status(ident: UUID, current: str, target: str) -> Case | None:
    async with connection() as conn:
        r = await conn.fetchrow(
            f"update cases set status = $3, updated_at = now() where id = $1 and status = $2 returning {COLUMNS}",
            ident,
            current,
            target,
        )
    return _row(r) if r else None

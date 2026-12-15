from __future__ import annotations

import json
from typing import Any
from uuid import UUID

from ..db import connection
from ..models.alert import Alert, AlertCreate, AlertPatch

COLUMNS = "id, transaction_id, rule_id, severity, raised_at, analyst_id, status, created_at, updated_at"
UPDATABLE = frozenset({"severity", "raised_at", "analyst_id"})


def _row(record: Any) -> Alert:
    return Alert.model_validate(dict(record))


async def list_alerts(*, limit: int = 50, offset: int = 0, **filters: Any) -> list[Alert]:
    where = ["deleted_at is null"]
    args: list[Any] = []
    for key, value in filters.items():
        if value is None:
            continue
        args.append(value)
        where.append(f"{key} = ${len(args)}")
    args += [limit, offset]
    sql = f"select {COLUMNS} from alerts where {' and '.join(where)} order by created_at desc, id desc limit ${len(args) - 1} offset ${len(args)}"
    async with connection() as conn:
        return [_row(r) for r in await conn.fetch(sql, *args)]


async def get_alert(ident: UUID) -> Alert | None:
    async with connection() as conn:
        r = await conn.fetchrow(f"select {COLUMNS} from alerts where id = $1 and deleted_at is null", ident)
    return _row(r) if r else None


async def insert_alert(data: AlertCreate) -> Alert:
    payload = data.model_dump()
    values = [json.dumps(v) if isinstance(v, (dict, list)) else v for v in (payload[k] for k in ("transaction_id", "rule_id", "severity", "raised_at", "analyst_id"))]
    placeholders = ", ".join(f"${i + 1}" for i in range(len(values)))
    async with connection() as conn:
        r = await conn.fetchrow(
            f"insert into alerts (transaction_id, rule_id, severity, raised_at, analyst_id) values ({placeholders}) returning {COLUMNS}", *values
        )
    return _row(r)


async def update_alert(ident: UUID, patch: AlertPatch) -> Alert | None:
    changes = {k: v for k, v in patch.model_dump(exclude_unset=True).items() if k in UPDATABLE}
    if not changes:
        return await get_alert(ident)
    sets = ", ".join(f"{k} = ${i + 2}" for i, k in enumerate(changes))
    async with connection() as conn:
        r = await conn.fetchrow(
            f"update alerts set {sets}, updated_at = now() where id = $1 and deleted_at is null returning {COLUMNS}",
            ident,
            *changes.values(),
        )
    return _row(r) if r else None
async def set_status(ident: UUID, current: str, target: str) -> Alert | None:
    async with connection() as conn:
        r = await conn.fetchrow(
            f"update alerts set status = $3, updated_at = now() where id = $1 and status = $2 returning {COLUMNS}",
            ident,
            current,
            target,
        )
    return _row(r) if r else None

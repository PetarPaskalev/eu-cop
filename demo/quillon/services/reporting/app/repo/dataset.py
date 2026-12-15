from __future__ import annotations

import json
from typing import Any
from uuid import UUID

from ..db import connection
from ..models.dataset import Dataset, DatasetCreate, DatasetPatch

COLUMNS = "id, name, owner_team, refresh_cron, row_count, status, created_at, updated_at"
UPDATABLE = frozenset({"name", "owner_team", "refresh_cron", "row_count"})


def _row(record: Any) -> Dataset:
    return Dataset.model_validate(dict(record))


async def list_datasets(*, limit: int = 50, offset: int = 0, **filters: Any) -> list[Dataset]:
    where = ["deleted_at is null"]
    args: list[Any] = []
    for key, value in filters.items():
        if value is None:
            continue
        args.append(value)
        where.append(f"{key} = ${len(args)}")
    args += [limit, offset]
    sql = f"select {COLUMNS} from datasets where {' and '.join(where)} order by created_at desc, id desc limit ${len(args) - 1} offset ${len(args)}"
    async with connection() as conn:
        return [_row(r) for r in await conn.fetch(sql, *args)]


async def get_dataset(ident: UUID) -> Dataset | None:
    async with connection() as conn:
        r = await conn.fetchrow(f"select {COLUMNS} from datasets where id = $1 and deleted_at is null", ident)
    return _row(r) if r else None


async def insert_dataset(data: DatasetCreate) -> Dataset:
    payload = data.model_dump()
    values = [json.dumps(v) if isinstance(v, (dict, list)) else v for v in (payload[k] for k in ("name", "owner_team", "refresh_cron", "row_count"))]
    placeholders = ", ".join(f"${i + 1}" for i in range(len(values)))
    async with connection() as conn:
        r = await conn.fetchrow(
            f"insert into datasets (name, owner_team, refresh_cron, row_count) values ({placeholders}) returning {COLUMNS}", *values
        )
    return _row(r)


async def update_dataset(ident: UUID, patch: DatasetPatch) -> Dataset | None:
    changes = {k: v for k, v in patch.model_dump(exclude_unset=True).items() if k in UPDATABLE}
    if not changes:
        return await get_dataset(ident)
    sets = ", ".join(f"{k} = ${i + 2}" for i, k in enumerate(changes))
    async with connection() as conn:
        r = await conn.fetchrow(
            f"update datasets set {sets}, updated_at = now() where id = $1 and deleted_at is null returning {COLUMNS}",
            ident,
            *changes.values(),
        )
    return _row(r) if r else None
async def set_status(ident: UUID, current: str, target: str) -> Dataset | None:
    async with connection() as conn:
        r = await conn.fetchrow(
            f"update datasets set status = $3, updated_at = now() where id = $1 and status = $2 returning {COLUMNS}",
            ident,
            current,
            target,
        )
    return _row(r) if r else None

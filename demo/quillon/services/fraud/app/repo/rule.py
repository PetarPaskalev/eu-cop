from __future__ import annotations

import json
from typing import Any
from uuid import UUID

from ..db import connection
from ..models.rule import Rule, RuleCreate, RulePatch

COLUMNS = "id, code, description, expression, enabled, version, created_at, updated_at"
UPDATABLE = frozenset({"description", "expression", "enabled"})


def _row(record: Any) -> Rule:
    return Rule.model_validate(dict(record))


async def list_rules(*, limit: int = 50, offset: int = 0, **filters: Any) -> list[Rule]:
    where = ["deleted_at is null"]
    args: list[Any] = []
    for key, value in filters.items():
        if value is None:
            continue
        args.append(value)
        where.append(f"{key} = ${len(args)}")
    args += [limit, offset]
    sql = f"select {COLUMNS} from rules where {' and '.join(where)} order by created_at desc, id desc limit ${len(args) - 1} offset ${len(args)}"
    async with connection() as conn:
        return [_row(r) for r in await conn.fetch(sql, *args)]


async def get_rule(ident: UUID) -> Rule | None:
    async with connection() as conn:
        r = await conn.fetchrow(f"select {COLUMNS} from rules where id = $1 and deleted_at is null", ident)
    return _row(r) if r else None


async def insert_rule(data: RuleCreate) -> Rule:
    payload = data.model_dump()
    values = [json.dumps(v) if isinstance(v, (dict, list)) else v for v in (payload[k] for k in ("code", "description", "expression", "enabled", "version"))]
    placeholders = ", ".join(f"${i + 1}" for i in range(len(values)))
    async with connection() as conn:
        r = await conn.fetchrow(
            f"insert into rules (code, description, expression, enabled, version) values ({placeholders}) returning {COLUMNS}", *values
        )
    return _row(r)


async def update_rule(ident: UUID, patch: RulePatch) -> Rule | None:
    changes = {k: v for k, v in patch.model_dump(exclude_unset=True).items() if k in UPDATABLE}
    if not changes:
        return await get_rule(ident)
    sets = ", ".join(f"{k} = ${i + 2}" for i, k in enumerate(changes))
    async with connection() as conn:
        r = await conn.fetchrow(
            f"update rules set {sets}, updated_at = now() where id = $1 and deleted_at is null returning {COLUMNS}",
            ident,
            *changes.values(),
        )
    return _row(r) if r else None

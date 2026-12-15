from __future__ import annotations

import json
from typing import Any
from uuid import UUID

from ..db import connection
from ..models.annual_statement import AnnualStatement, AnnualStatementCreate, AnnualStatementPatch

COLUMNS = "id, profile_id, tax_year, interest_cents, withheld_cents, currency, generated_at, status, created_at, updated_at"
UPDATABLE = frozenset({"tax_year", "interest_cents", "withheld_cents", "generated_at"})


def _row(record: Any) -> AnnualStatement:
    return AnnualStatement.model_validate(dict(record))


async def list_annual_statements(*, limit: int = 50, offset: int = 0, **filters: Any) -> list[AnnualStatement]:
    where = ["deleted_at is null"]
    args: list[Any] = []
    for key, value in filters.items():
        if value is None:
            continue
        args.append(value)
        where.append(f"{key} = ${len(args)}")
    args += [limit, offset]
    sql = f"select {COLUMNS} from annual_statements where {' and '.join(where)} order by created_at desc, id desc limit ${len(args) - 1} offset ${len(args)}"
    async with connection() as conn:
        return [_row(r) for r in await conn.fetch(sql, *args)]


async def get_annual_statement(ident: UUID) -> AnnualStatement | None:
    async with connection() as conn:
        r = await conn.fetchrow(f"select {COLUMNS} from annual_statements where id = $1 and deleted_at is null", ident)
    return _row(r) if r else None


async def insert_annual_statement(data: AnnualStatementCreate) -> AnnualStatement:
    payload = data.model_dump()
    values = [json.dumps(v) if isinstance(v, (dict, list)) else v for v in (payload[k] for k in ("profile_id", "tax_year", "interest_cents", "withheld_cents", "currency", "generated_at"))]
    placeholders = ", ".join(f"${i + 1}" for i in range(len(values)))
    async with connection() as conn:
        r = await conn.fetchrow(
            f"insert into annual_statements (profile_id, tax_year, interest_cents, withheld_cents, currency, generated_at) values ({placeholders}) returning {COLUMNS}", *values
        )
    return _row(r)


async def update_annual_statement(ident: UUID, patch: AnnualStatementPatch) -> AnnualStatement | None:
    changes = {k: v for k, v in patch.model_dump(exclude_unset=True).items() if k in UPDATABLE}
    if not changes:
        return await get_annual_statement(ident)
    sets = ", ".join(f"{k} = ${i + 2}" for i, k in enumerate(changes))
    async with connection() as conn:
        r = await conn.fetchrow(
            f"update annual_statements set {sets}, updated_at = now() where id = $1 and deleted_at is null returning {COLUMNS}",
            ident,
            *changes.values(),
        )
    return _row(r) if r else None
async def set_status(ident: UUID, current: str, target: str) -> AnnualStatement | None:
    async with connection() as conn:
        r = await conn.fetchrow(
            f"update annual_statements set status = $3, updated_at = now() where id = $1 and status = $2 returning {COLUMNS}",
            ident,
            current,
            target,
        )
    return _row(r) if r else None

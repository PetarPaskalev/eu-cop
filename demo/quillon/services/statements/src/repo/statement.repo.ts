import { sql, db, type Tx, ConcurrencyError } from "@quillon/db";
import type { Cursor } from "@quillon/http";
import type { Statement, StatementCreate, StatementPatch } from "../domain/statement.js";

const COLUMNS = sql.raw("id, account_id, period_start, period_end, opening_cents, closing_cents, currency, status, created_at, updated_at");

export interface StatementFilter { account_id?: string; status?: "pending" | "generated" | "delivered" | "failed" }

export const statementRepo = {
  async list(f: StatementFilter, page: { after?: Cursor; limit?: number; offset?: number }, tx: Tx = db) {
    const limit = page.limit ?? 50;
    const rows = await tx.many<Statement>(sql`
      select ${COLUMNS} from statements
      where deleted_at is null
      ${f.account_id ? sql`and account_id = ${f.account_id}` : sql``}
      ${f.status ? sql`and status = ${f.status}` : sql``}
      ${page.after ? sql`and (created_at, id) < (${page.after.ts}, ${page.after.id})` : sql``}
      order by created_at desc, id desc
      limit ${limit + 1} offset ${page.offset ?? 0}`);
    const more = rows.length > limit;
    const items = more ? rows.slice(0, limit) : rows;
    const tail = items.at(-1);
    return { rows: items, last: more && tail ? { ts: tail.created_at, id: tail.id } : null };
  },

  get(id: string, tx: Tx = db): Promise<Statement | null> {
    return tx.maybeOne<Statement>(sql`select ${COLUMNS} from statements where id = ${id} and deleted_at is null`);
  },

  findByIdempotencyKey(key: string, tx: Tx = db): Promise<Statement | null> {
    return tx.maybeOne<Statement>(sql`
      select ${COLUMNS} from statements
      where idempotency_key = ${key} and created_at > now() - interval '24 hours'`);
  },

  insert(input: StatementCreate, idempotencyKey: string | null, tx: Tx = db): Promise<Statement> {
    return tx.one<Statement>(sql`
      insert into statements (account_id, period_start, period_end, opening_cents, closing_cents, currency, status, idempotency_key)
      values (${input.account_id}, ${input.period_start}, ${input.period_end}, ${input.opening_cents}, ${input.closing_cents}, ${input.currency}, 'pending', ${idempotencyKey})
      returning ${COLUMNS}`);
  },

  update(id: string, patch: StatementPatch, tx: Tx = db): Promise<Statement | null> {
    return tx.maybeOne<Statement>(sql`
      update statements set ${sql.assignments(patch)}, updated_at = now()
      where id = ${id} and deleted_at is null
      returning ${COLUMNS}`);
  },
  async setStatus(id: string, from: Statement["status"], to: Statement["status"], tx: Tx = db): Promise<Statement> {
    const row = await tx.maybeOne<Statement>(sql`
      update statements set status = ${to}, updated_at = now()
      where id = ${id} and status = ${from} and deleted_at is null
      returning ${COLUMNS}`);
    if (!row) throw new ConcurrencyError("statement", id);
    return row;
  },

  async softDelete(id: string, tx: Tx = db): Promise<boolean> {
    const r = await tx.query(sql`update statements set deleted_at = now() where id = ${id} and deleted_at is null`);
    return r.rowCount === 1;
  },
};

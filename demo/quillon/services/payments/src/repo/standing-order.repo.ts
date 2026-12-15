import { pool, ConcurrencyError, type Queryable } from "@quillon/db";
import type { StandingOrder, StandingOrderCreate, StandingOrderPatch } from "../domain/standing-order.js";

const COLS = "id, source_account_id, beneficiary_id, amount_cents, currency, interval, next_run_on, end_on, status, created_at, updated_at";
const UPDATABLE = new Set(["amount_cents", "interval", "next_run_on", "end_on"]);

export interface StandingOrderFilter { source_account_id?: string; beneficiary_id?: string; interval?: "weekly" | "monthly" | "quarterly"; status?: "active" | "paused" | "ended" }

function whereClause(f: StandingOrderFilter, params: unknown[]): string {
  const where = ["deleted_at is null"];
  if (f.source_account_id !== undefined) { params.push(f.source_account_id); where.push(`source_account_id = ${params.length}`); }
  if (f.beneficiary_id !== undefined) { params.push(f.beneficiary_id); where.push(`beneficiary_id = ${params.length}`); }
  if (f.interval !== undefined) { params.push(f.interval); where.push(`interval = ${params.length}`); }
  if (f.status !== undefined) { params.push(f.status); where.push(`status = ${params.length}`); }
  return where.join(" and ");
}

export const standingOrderRepo = {
  async list(f: StandingOrderFilter, page: { limit?: number; offset?: number; after?: { ts: string; id: string } }, client: Queryable = pool) {
    const params: unknown[] = [];
    let where = whereClause(f, params);
    if (page.after) {
      params.push(page.after.ts, page.after.id);
      where += ` and (created_at, id) < ($${params.length - 1}, $${params.length})`;
    }
    const limit = page.limit ?? 50;
    params.push(limit + 1, page.offset ?? 0);
    const { rows } = await client.query<StandingOrder>(
      `select ${COLS} from standing_orders where ${where} order by created_at desc, id desc limit $${params.length - 1} offset $${params.length}`,
      params,
    );
    const more = rows.length > limit;
    const items = more ? rows.slice(0, limit) : rows;
    const tail = items.at(-1);
    return { rows: items, last: more && tail ? { ts: tail.created_at, id: tail.id } : null };
  },

  async get(id: string, client: Queryable = pool): Promise<StandingOrder | null> {
    const { rows } = await client.query<StandingOrder>(`select ${COLS} from standing_orders where id = $1 and deleted_at is null`, [id]);
    return rows[0] ?? null;
  },

  async findByIdempotencyKey(key: string, client: Queryable = pool): Promise<StandingOrder | null> {
    const { rows } = await client.query<StandingOrder>(
      `select ${COLS} from standing_orders where idempotency_key = $1 and created_at > now() - interval '24 hours'`,
      [key],
    );
    return rows[0] ?? null;
  },

  async insert(input: StandingOrderCreate, idempotencyKey: string | null, client: Queryable = pool): Promise<StandingOrder> {
    const { rows } = await client.query<StandingOrder>(
      `insert into standing_orders (source_account_id, beneficiary_id, amount_cents, currency, interval, next_run_on, end_on, idempotency_key) values ($1, $2, $3, $4, $5, $6, $7, $8) returning ${COLS}`,
      [input.source_account_id, input.beneficiary_id, input.amount_cents, input.currency, input.interval, input.next_run_on, input.end_on, idempotencyKey],
    );
    return rows[0]!;
  },

  async update(id: string, patch: StandingOrderPatch, client: Queryable = pool): Promise<StandingOrder | null> {
    const entries = Object.entries(patch).filter(([k]) => UPDATABLE.has(k));
    if (entries.length === 0) return this.get(id, client);
    const sets = entries.map(([k], i) => `${k} = $${i + 2}`).join(", ");
    const { rows } = await client.query<StandingOrder>(
      `update standing_orders set ${sets}, updated_at = now() where id = $1 and deleted_at is null returning ${COLS}`,
      [id, ...entries.map(([, v]) => v)],
    );
    return rows[0] ?? null;
  },
  async setStatus(id: string, from: StandingOrder["status"], to: StandingOrder["status"], client: Queryable = pool): Promise<StandingOrder> {
    const { rows } = await client.query<StandingOrder>(
      `update standing_orders set status = $3, updated_at = now() where id = $1 and status = $2 and deleted_at is null returning ${COLS}`,
      [id, from, to],
    );
    if (!rows[0]) throw new ConcurrencyError("standing-order", id);
    return rows[0];
  },

  async softDelete(id: string, client: Queryable = pool): Promise<boolean> {
    const r = await client.query(`update standing_orders set deleted_at = now() where id = $1 and deleted_at is null`, [id]);
    return r.rowCount === 1;
  },
};

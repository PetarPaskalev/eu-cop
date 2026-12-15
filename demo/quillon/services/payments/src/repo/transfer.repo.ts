import { pool, ConcurrencyError, type Queryable } from "@quillon/db";
import type { Transfer, TransferCreate, TransferPatch } from "../domain/transfer.js";

const COLS = "id, source_account_id, beneficiary_id, amount_cents, currency, reference, scheme, executed_at, status, created_at, updated_at";
const UPDATABLE = new Set(["amount_cents", "reference", "scheme", "executed_at"]);

export interface TransferFilter { source_account_id?: string; beneficiary_id?: string; scheme?: "sepa_ct" | "sepa_inst" | "internal"; status?: "created" | "screening" | "submitted" | "executed" | "returned" | "failed" }

function whereClause(f: TransferFilter, params: unknown[]): string {
  const where = ["deleted_at is null"];
  if (f.source_account_id !== undefined) { params.push(f.source_account_id); where.push(`source_account_id = ${params.length}`); }
  if (f.beneficiary_id !== undefined) { params.push(f.beneficiary_id); where.push(`beneficiary_id = ${params.length}`); }
  if (f.scheme !== undefined) { params.push(f.scheme); where.push(`scheme = ${params.length}`); }
  if (f.status !== undefined) { params.push(f.status); where.push(`status = ${params.length}`); }
  return where.join(" and ");
}

export const transferRepo = {
  async list(f: TransferFilter, page: { limit?: number; offset?: number; after?: { ts: string; id: string } }, client: Queryable = pool) {
    const params: unknown[] = [];
    let where = whereClause(f, params);
    if (page.after) {
      params.push(page.after.ts, page.after.id);
      where += ` and (created_at, id) < ($${params.length - 1}, $${params.length})`;
    }
    const limit = page.limit ?? 50;
    params.push(limit + 1, page.offset ?? 0);
    const { rows } = await client.query<Transfer>(
      `select ${COLS} from transfers where ${where} order by created_at desc, id desc limit $${params.length - 1} offset $${params.length}`,
      params,
    );
    const more = rows.length > limit;
    const items = more ? rows.slice(0, limit) : rows;
    const tail = items.at(-1);
    return { rows: items, last: more && tail ? { ts: tail.created_at, id: tail.id } : null };
  },

  async get(id: string, client: Queryable = pool): Promise<Transfer | null> {
    const { rows } = await client.query<Transfer>(`select ${COLS} from transfers where id = $1 and deleted_at is null`, [id]);
    return rows[0] ?? null;
  },

  async findByIdempotencyKey(key: string, client: Queryable = pool): Promise<Transfer | null> {
    const { rows } = await client.query<Transfer>(
      `select ${COLS} from transfers where idempotency_key = $1 and created_at > now() - interval '24 hours'`,
      [key],
    );
    return rows[0] ?? null;
  },

  async insert(input: TransferCreate, idempotencyKey: string | null, client: Queryable = pool): Promise<Transfer> {
    const { rows } = await client.query<Transfer>(
      `insert into transfers (source_account_id, beneficiary_id, amount_cents, currency, reference, scheme, executed_at, idempotency_key) values ($1, $2, $3, $4, $5, $6, $7, $8) returning ${COLS}`,
      [input.source_account_id, input.beneficiary_id, input.amount_cents, input.currency, input.reference, input.scheme, input.executed_at, idempotencyKey],
    );
    return rows[0]!;
  },

  async update(id: string, patch: TransferPatch, client: Queryable = pool): Promise<Transfer | null> {
    const entries = Object.entries(patch).filter(([k]) => UPDATABLE.has(k));
    if (entries.length === 0) return this.get(id, client);
    const sets = entries.map(([k], i) => `${k} = $${i + 2}`).join(", ");
    const { rows } = await client.query<Transfer>(
      `update transfers set ${sets}, updated_at = now() where id = $1 and deleted_at is null returning ${COLS}`,
      [id, ...entries.map(([, v]) => v)],
    );
    return rows[0] ?? null;
  },
  async setStatus(id: string, from: Transfer["status"], to: Transfer["status"], client: Queryable = pool): Promise<Transfer> {
    const { rows } = await client.query<Transfer>(
      `update transfers set status = $3, updated_at = now() where id = $1 and status = $2 and deleted_at is null returning ${COLS}`,
      [id, from, to],
    );
    if (!rows[0]) throw new ConcurrencyError("transfer", id);
    return rows[0];
  },

  async softDelete(id: string, client: Queryable = pool): Promise<boolean> {
    const r = await client.query(`update transfers set deleted_at = now() where id = $1 and deleted_at is null`, [id]);
    return r.rowCount === 1;
  },
};

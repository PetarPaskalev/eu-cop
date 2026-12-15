import { pool, ConcurrencyError, type Queryable } from "@quillon/db";
import type { Delivery, DeliveryCreate, DeliveryPatch } from "../domain/delivery.js";

const COLS = "id, channel_id, profile_id, template_key, attempted_at, provider_ref, status, created_at, updated_at";
const UPDATABLE = new Set(["template_key", "attempted_at", "provider_ref"]);

export interface DeliveryFilter { channel_id?: string; profile_id?: string; status?: "queued" | "sent" | "delivered" | "bounced" | "failed" }

function whereClause(f: DeliveryFilter, params: unknown[]): string {
  const where = ["deleted_at is null"];
  if (f.channel_id !== undefined) { params.push(f.channel_id); where.push(`channel_id = ${params.length}`); }
  if (f.profile_id !== undefined) { params.push(f.profile_id); where.push(`profile_id = ${params.length}`); }
  if (f.status !== undefined) { params.push(f.status); where.push(`status = ${params.length}`); }
  return where.join(" and ");
}

export const deliveryRepo = {
  async list(f: DeliveryFilter, page: { limit?: number; offset?: number; after?: { ts: string; id: string } }, client: Queryable = pool) {
    const params: unknown[] = [];
    let where = whereClause(f, params);
    if (page.after) {
      params.push(page.after.ts, page.after.id);
      where += ` and (created_at, id) < ($${params.length - 1}, $${params.length})`;
    }
    const limit = page.limit ?? 50;
    params.push(limit + 1, page.offset ?? 0);
    const { rows } = await client.query<Delivery>(
      `select ${COLS} from deliveries where ${where} order by created_at desc, id desc limit $${params.length - 1} offset $${params.length}`,
      params,
    );
    const more = rows.length > limit;
    const items = more ? rows.slice(0, limit) : rows;
    const tail = items.at(-1);
    return { rows: items, last: more && tail ? { ts: tail.created_at, id: tail.id } : null };
  },

  async get(id: string, client: Queryable = pool): Promise<Delivery | null> {
    const { rows } = await client.query<Delivery>(`select ${COLS} from deliveries where id = $1 and deleted_at is null`, [id]);
    return rows[0] ?? null;
  },

  async findByIdempotencyKey(key: string, client: Queryable = pool): Promise<Delivery | null> {
    const { rows } = await client.query<Delivery>(
      `select ${COLS} from deliveries where idempotency_key = $1 and created_at > now() - interval '24 hours'`,
      [key],
    );
    return rows[0] ?? null;
  },

  async insert(input: DeliveryCreate, idempotencyKey: string | null, client: Queryable = pool): Promise<Delivery> {
    const { rows } = await client.query<Delivery>(
      `insert into deliveries (channel_id, profile_id, template_key, attempted_at, provider_ref, idempotency_key) values ($1, $2, $3, $4, $5, $6) returning ${COLS}`,
      [input.channel_id, input.profile_id, input.template_key, input.attempted_at, input.provider_ref, idempotencyKey],
    );
    return rows[0]!;
  },

  async update(id: string, patch: DeliveryPatch, client: Queryable = pool): Promise<Delivery | null> {
    const entries = Object.entries(patch).filter(([k]) => UPDATABLE.has(k));
    if (entries.length === 0) return this.get(id, client);
    const sets = entries.map(([k], i) => `${k} = $${i + 2}`).join(", ");
    const { rows } = await client.query<Delivery>(
      `update deliveries set ${sets}, updated_at = now() where id = $1 and deleted_at is null returning ${COLS}`,
      [id, ...entries.map(([, v]) => v)],
    );
    return rows[0] ?? null;
  },
  async setStatus(id: string, from: Delivery["status"], to: Delivery["status"], client: Queryable = pool): Promise<Delivery> {
    const { rows } = await client.query<Delivery>(
      `update deliveries set status = $3, updated_at = now() where id = $1 and status = $2 and deleted_at is null returning ${COLS}`,
      [id, from, to],
    );
    if (!rows[0]) throw new ConcurrencyError("delivery", id);
    return rows[0];
  },

  async softDelete(id: string, client: Queryable = pool): Promise<boolean> {
    const r = await client.query(`update deliveries set deleted_at = now() where id = $1 and deleted_at is null`, [id]);
    return r.rowCount === 1;
  },
};

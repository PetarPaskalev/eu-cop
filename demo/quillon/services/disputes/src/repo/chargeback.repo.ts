import { kysely, ConcurrencyError, type Kysely, type QuillonDb } from "@quillon/db";
import type { Chargeback, ChargebackCreate, ChargebackPatch } from "../domain/chargeback.js";

export interface ChargebackFilter { dispute_id?: string; stage?: "first_chargeback" | "representment" | "pre_arbitration" | "arbitration"; status?: "pending" | "accepted" | "rejected" }

/** Repository for `chargebacks`. Soft-deleted rows are invisible to every method. */
export class ChargebackRepository {
  constructor(private readonly db: Kysely<QuillonDb> = kysely) {}

  private base(f: ChargebackFilter) {
    let q = this.db.selectFrom("chargebacks").where("deleted_at", "is", null);
    if (f.dispute_id !== undefined) q = q.where("dispute_id", "=", f.dispute_id);
    if (f.stage !== undefined) q = q.where("stage", "=", f.stage);
    if (f.status !== undefined) q = q.where("status", "=", f.status);
    return q;
  }

  async list(f: ChargebackFilter, page: { limit?: number; offset?: number; after?: { ts: string; id: string } }) {
    const limit = page.limit ?? 50;
    let q = this.base(f).selectAll().orderBy("created_at", "desc").orderBy("id", "desc").limit(limit + 1);
    if (page.offset) q = q.offset(page.offset);
    if (page.after) q = q.where((eb) => eb.or([eb("created_at", "<", page.after!.ts), eb.and([eb("created_at", "=", page.after!.ts), eb("id", "<", page.after!.id)])]));
    const rows = (await q.execute()) as Chargeback[];
    const more = rows.length > limit;
    const items = more ? rows.slice(0, limit) : rows;
    const tail = items.at(-1);
    return { rows: items, last: more && tail ? { ts: tail.created_at, id: tail.id } : null };
  }

  async get(id: string): Promise<Chargeback | null> {
    const row = await this.base({}).selectAll().where("id", "=", id).executeTakeFirst();
    return (row as Chargeback | undefined) ?? null;
  }

  async findByIdempotencyKey(key: string): Promise<Chargeback | null> {
    const since = new Date(Date.now() - 24 * 3600_000).toISOString();
    const row = await this.db.selectFrom("chargebacks").selectAll().where("idempotency_key", "=", key).where("created_at", ">", since).executeTakeFirst();
    return (row as Chargeback | undefined) ?? null;
  }

  async insert(input: ChargebackCreate, idempotencyKey: string | null): Promise<Chargeback> {
    const row = await this.db
      .insertInto("chargebacks")
      .values({
        ...input,
        // no JSON columns
        idempotency_key: idempotencyKey,
      })
      .returningAll()
      .executeTakeFirstOrThrow();
    return row as Chargeback;
  }

  async update(id: string, patch: ChargebackPatch): Promise<Chargeback | null> {
    const row = await this.db
      .updateTable("chargebacks")
      .set({ ...patch, updated_at: new Date().toISOString() })
      .where("id", "=", id)
      .where("deleted_at", "is", null)
      .returningAll()
      .executeTakeFirst();
    return (row as Chargeback | undefined) ?? null;
  }
  async setStatus(id: string, from: Chargeback["status"], to: Chargeback["status"]): Promise<Chargeback> {
    const row = await this.db
      .updateTable("chargebacks")
      .set({ status: to, updated_at: new Date().toISOString() })
      .where("id", "=", id)
      .where("status", "=", from)
      .where("deleted_at", "is", null)
      .returningAll()
      .executeTakeFirst();
    if (!row) throw new ConcurrencyError("chargeback", id);
    return row as Chargeback;
  }

  async softDelete(id: string): Promise<boolean> {
    const r = await this.db.updateTable("chargebacks").set({ deleted_at: new Date().toISOString() }).where("id", "=", id).where("deleted_at", "is", null).executeTakeFirst();
    return Number(r.numUpdatedRows) === 1;
  }
}

export const chargebackRepo = new ChargebackRepository();

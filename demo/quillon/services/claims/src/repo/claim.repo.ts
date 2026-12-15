import { kysely, ConcurrencyError, type Kysely, type QuillonDb } from "@quillon/db";
import type { Claim, ClaimCreate, ClaimPatch } from "../domain/claim.js";

export interface ClaimFilter { policy_id?: string; claimant_profile_id?: string; channel?: "app" | "email" | "post"; status?: "submitted" | "in_review" | "info_requested" | "settled" | "closed" }

/** Repository for `claims`. Soft-deleted rows are invisible to every method. */
export class ClaimRepository {
  constructor(private readonly db: Kysely<QuillonDb> = kysely) {}

  private base(f: ClaimFilter) {
    let q = this.db.selectFrom("claims").where("deleted_at", "is", null);
    if (f.policy_id !== undefined) q = q.where("policy_id", "=", f.policy_id);
    if (f.claimant_profile_id !== undefined) q = q.where("claimant_profile_id", "=", f.claimant_profile_id);
    if (f.channel !== undefined) q = q.where("channel", "=", f.channel);
    if (f.status !== undefined) q = q.where("status", "=", f.status);
    return q;
  }

  async list(f: ClaimFilter, page: { limit?: number; offset?: number; after?: { ts: string; id: string } }) {
    const limit = page.limit ?? 50;
    let q = this.base(f).selectAll().orderBy("created_at", "desc").orderBy("id", "desc").limit(limit + 1);
    if (page.offset) q = q.offset(page.offset);
    if (page.after) q = q.where((eb) => eb.or([eb("created_at", "<", page.after!.ts), eb.and([eb("created_at", "=", page.after!.ts), eb("id", "<", page.after!.id)])]));
    const rows = (await q.execute()) as Claim[];
    const more = rows.length > limit;
    const items = more ? rows.slice(0, limit) : rows;
    const tail = items.at(-1);
    return { rows: items, last: more && tail ? { ts: tail.created_at, id: tail.id } : null };
  }

  async get(id: string): Promise<Claim | null> {
    const row = await this.base({}).selectAll().where("id", "=", id).executeTakeFirst();
    return (row as Claim | undefined) ?? null;
  }

  async findByIdempotencyKey(key: string): Promise<Claim | null> {
    const since = new Date(Date.now() - 24 * 3600_000).toISOString();
    const row = await this.db.selectFrom("claims").selectAll().where("idempotency_key", "=", key).where("created_at", ">", since).executeTakeFirst();
    return (row as Claim | undefined) ?? null;
  }

  async insert(input: ClaimCreate, idempotencyKey: string | null): Promise<Claim> {
    const row = await this.db
      .insertInto("claims")
      .values({
        ...input,
        // no JSON columns
        idempotency_key: idempotencyKey,
      })
      .returningAll()
      .executeTakeFirstOrThrow();
    return row as Claim;
  }

  async update(id: string, patch: ClaimPatch): Promise<Claim | null> {
    const row = await this.db
      .updateTable("claims")
      .set({ ...patch, updated_at: new Date().toISOString() })
      .where("id", "=", id)
      .where("deleted_at", "is", null)
      .returningAll()
      .executeTakeFirst();
    return (row as Claim | undefined) ?? null;
  }
  async setStatus(id: string, from: Claim["status"], to: Claim["status"]): Promise<Claim> {
    const row = await this.db
      .updateTable("claims")
      .set({ status: to, updated_at: new Date().toISOString() })
      .where("id", "=", id)
      .where("status", "=", from)
      .where("deleted_at", "is", null)
      .returningAll()
      .executeTakeFirst();
    if (!row) throw new ConcurrencyError("claim", id);
    return row as Claim;
  }

  async softDelete(id: string): Promise<boolean> {
    const r = await this.db.updateTable("claims").set({ deleted_at: new Date().toISOString() }).where("id", "=", id).where("deleted_at", "is", null).executeTakeFirst();
    return Number(r.numUpdatedRows) === 1;
  }
}

export const claimRepo = new ClaimRepository();

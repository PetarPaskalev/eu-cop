import { kysely, ConcurrencyError, type Kysely, type QuillonDb } from "@quillon/db";
import type { Entry, EntryCreate, EntryPatch } from "../domain/entry.js";

export interface EntryFilter { journal_id?: string; ledger_account_id?: string; direction?: "debit" | "credit" }

/** Repository for `entries`. Soft-deleted rows are invisible to every method. */
export class EntryRepository {
  constructor(private readonly db: Kysely<QuillonDb> = kysely) {}

  private base(f: EntryFilter) {
    let q = this.db.selectFrom("entries").where("deleted_at", "is", null);
    if (f.journal_id !== undefined) q = q.where("journal_id", "=", f.journal_id);
    if (f.ledger_account_id !== undefined) q = q.where("ledger_account_id", "=", f.ledger_account_id);
    if (f.direction !== undefined) q = q.where("direction", "=", f.direction);
    return q;
  }

  async list(f: EntryFilter, page: { limit?: number; offset?: number; after?: { ts: string; id: string } }) {
    const limit = page.limit ?? 50;
    let q = this.base(f).selectAll().orderBy("created_at", "desc").orderBy("id", "desc").limit(limit + 1);
    if (page.offset) q = q.offset(page.offset);
    if (page.after) q = q.where((eb) => eb.or([eb("created_at", "<", page.after!.ts), eb.and([eb("created_at", "=", page.after!.ts), eb("id", "<", page.after!.id)])]));
    const rows = (await q.execute()) as Entry[];
    const more = rows.length > limit;
    const items = more ? rows.slice(0, limit) : rows;
    const tail = items.at(-1);
    return { rows: items, last: more && tail ? { ts: tail.created_at, id: tail.id } : null };
  }

  async get(id: string): Promise<Entry | null> {
    const row = await this.base({}).selectAll().where("id", "=", id).executeTakeFirst();
    return (row as Entry | undefined) ?? null;
  }

  async findByIdempotencyKey(key: string): Promise<Entry | null> {
    const since = new Date(Date.now() - 24 * 3600_000).toISOString();
    const row = await this.db.selectFrom("entries").selectAll().where("idempotency_key", "=", key).where("created_at", ">", since).executeTakeFirst();
    return (row as Entry | undefined) ?? null;
  }

  async insert(input: EntryCreate, idempotencyKey: string | null): Promise<Entry> {
    const row = await this.db
      .insertInto("entries")
      .values({
        ...input,
        // no JSON columns
        idempotency_key: idempotencyKey,
      })
      .returningAll()
      .executeTakeFirstOrThrow();
    return row as Entry;
  }

  async update(id: string, patch: EntryPatch): Promise<Entry | null> {
    const row = await this.db
      .updateTable("entries")
      .set({ ...patch, updated_at: new Date().toISOString() })
      .where("id", "=", id)
      .where("deleted_at", "is", null)
      .returningAll()
      .executeTakeFirst();
    return (row as Entry | undefined) ?? null;
  }

  async softDelete(id: string): Promise<boolean> {
    const r = await this.db.updateTable("entries").set({ deleted_at: new Date().toISOString() }).where("id", "=", id).where("deleted_at", "is", null).executeTakeFirst();
    return Number(r.numUpdatedRows) === 1;
  }
}

export const entryRepo = new EntryRepository();

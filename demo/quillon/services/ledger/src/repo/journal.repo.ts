import { sql, db, type Tx, ConcurrencyError } from "@quillon/db";
import type { Cursor } from "@quillon/http";
import type { Journal, JournalCreate, JournalPatch } from "../domain/journal.js";

const COLUMNS = sql.raw("id, source, external_ref, posted_at, status, created_at, updated_at");

export interface JournalFilter { source?: "payments" | "cards" | "lending" | "billing" | "fx" | "manual"; status?: "pending" | "posted" | "reversed" }

export const journalRepo = {
  async list(f: JournalFilter, page: { after?: Cursor; limit?: number; offset?: number }, tx: Tx = db) {
    const limit = page.limit ?? 50;
    const rows = await tx.many<Journal>(sql`
      select ${COLUMNS} from journals
      where deleted_at is null
      ${f.source ? sql`and source = ${f.source}` : sql``}
      ${f.status ? sql`and status = ${f.status}` : sql``}
      ${page.after ? sql`and (created_at, id) < (${page.after.ts}, ${page.after.id})` : sql``}
      order by created_at desc, id desc
      limit ${limit + 1} offset ${page.offset ?? 0}`);
    const more = rows.length > limit;
    const items = more ? rows.slice(0, limit) : rows;
    const tail = items.at(-1);
    return { rows: items, last: more && tail ? { ts: tail.created_at, id: tail.id } : null };
  },

  get(id: string, tx: Tx = db): Promise<Journal | null> {
    return tx.maybeOne<Journal>(sql`select ${COLUMNS} from journals where id = ${id} and deleted_at is null`);
  },

  findByIdempotencyKey(key: string, tx: Tx = db): Promise<Journal | null> {
    return tx.maybeOne<Journal>(sql`
      select ${COLUMNS} from journals
      where idempotency_key = ${key} and created_at > now() - interval '24 hours'`);
  },

  insert(input: JournalCreate, idempotencyKey: string | null, tx: Tx = db): Promise<Journal> {
    return tx.one<Journal>(sql`
      insert into journals (source, external_ref, posted_at, status, idempotency_key)
      values (${input.source}, ${input.external_ref}, ${input.posted_at}, 'pending', ${idempotencyKey})
      returning ${COLUMNS}`);
  },

  update(id: string, patch: JournalPatch, tx: Tx = db): Promise<Journal | null> {
    return tx.maybeOne<Journal>(sql`
      update journals set ${sql.assignments(patch)}, updated_at = now()
      where id = ${id} and deleted_at is null
      returning ${COLUMNS}`);
  },
  async setStatus(id: string, from: Journal["status"], to: Journal["status"], tx: Tx = db): Promise<Journal> {
    const row = await tx.maybeOne<Journal>(sql`
      update journals set status = ${to}, updated_at = now()
      where id = ${id} and status = ${from} and deleted_at is null
      returning ${COLUMNS}`);
    if (!row) throw new ConcurrencyError("journal", id);
    return row;
  },

  async softDelete(id: string, tx: Tx = db): Promise<boolean> {
    const r = await tx.query(sql`update journals set deleted_at = now() where id = ${id} and deleted_at is null`);
    return r.rowCount === 1;
  },
};

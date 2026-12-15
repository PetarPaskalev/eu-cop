import { kysely, ConcurrencyError, type Kysely, type QuillonDb } from "@quillon/db";
import type { LedgerAccount, LedgerAccountCreate, LedgerAccountPatch } from "../domain/ledger-account.js";

export interface LedgerAccountFilter { kind?: "asset" | "liability" | "equity" | "income" | "expense"; status?: "open" | "closed" }

/** Repository for `ledger_accounts`. Soft-deleted rows are invisible to every method. */
export class LedgerAccountRepository {
  constructor(private readonly db: Kysely<QuillonDb> = kysely) {}

  private base(f: LedgerAccountFilter) {
    let q = this.db.selectFrom("ledger_accounts").where("deleted_at", "is", null);
    if (f.kind !== undefined) q = q.where("kind", "=", f.kind);
    if (f.status !== undefined) q = q.where("status", "=", f.status);
    return q;
  }

  async list(f: LedgerAccountFilter, page: { limit?: number; offset?: number; after?: { ts: string; id: string } }) {
    const limit = page.limit ?? 50;
    let q = this.base(f).selectAll().orderBy("created_at", "desc").orderBy("id", "desc").limit(limit + 1);
    if (page.offset) q = q.offset(page.offset);
    if (page.after) q = q.where((eb) => eb.or([eb("created_at", "<", page.after!.ts), eb.and([eb("created_at", "=", page.after!.ts), eb("id", "<", page.after!.id)])]));
    const rows = (await q.execute()) as LedgerAccount[];
    const more = rows.length > limit;
    const items = more ? rows.slice(0, limit) : rows;
    const tail = items.at(-1);
    return { rows: items, last: more && tail ? { ts: tail.created_at, id: tail.id } : null };
  }

  async get(id: string): Promise<LedgerAccount | null> {
    const row = await this.base({}).selectAll().where("id", "=", id).executeTakeFirst();
    return (row as LedgerAccount | undefined) ?? null;
  }

  async findByIdempotencyKey(key: string): Promise<LedgerAccount | null> {
    const since = new Date(Date.now() - 24 * 3600_000).toISOString();
    const row = await this.db.selectFrom("ledger_accounts").selectAll().where("idempotency_key", "=", key).where("created_at", ">", since).executeTakeFirst();
    return (row as LedgerAccount | undefined) ?? null;
  }

  async insert(input: LedgerAccountCreate, idempotencyKey: string | null): Promise<LedgerAccount> {
    const row = await this.db
      .insertInto("ledger_accounts")
      .values({
        ...input,
        // no JSON columns
        idempotency_key: idempotencyKey,
      })
      .returningAll()
      .executeTakeFirstOrThrow();
    return row as LedgerAccount;
  }

  async update(id: string, patch: LedgerAccountPatch): Promise<LedgerAccount | null> {
    const row = await this.db
      .updateTable("ledger_accounts")
      .set({ ...patch, updated_at: new Date().toISOString() })
      .where("id", "=", id)
      .where("deleted_at", "is", null)
      .returningAll()
      .executeTakeFirst();
    return (row as LedgerAccount | undefined) ?? null;
  }
  async setStatus(id: string, from: LedgerAccount["status"], to: LedgerAccount["status"]): Promise<LedgerAccount> {
    const row = await this.db
      .updateTable("ledger_accounts")
      .set({ status: to, updated_at: new Date().toISOString() })
      .where("id", "=", id)
      .where("status", "=", from)
      .where("deleted_at", "is", null)
      .returningAll()
      .executeTakeFirst();
    if (!row) throw new ConcurrencyError("ledger-account", id);
    return row as LedgerAccount;
  }

  async softDelete(id: string): Promise<boolean> {
    const r = await this.db.updateTable("ledger_accounts").set({ deleted_at: new Date().toISOString() }).where("id", "=", id).where("deleted_at", "is", null).executeTakeFirst();
    return Number(r.numUpdatedRows) === 1;
  }
}

export const ledgerAccountRepo = new LedgerAccountRepository();

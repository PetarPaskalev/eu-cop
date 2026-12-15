import { sql, db, type Tx, ConcurrencyError } from "@quillon/db";
import type { Cursor } from "@quillon/http";
import type { Invoice, InvoiceCreate, InvoicePatch } from "../domain/invoice.js";

const COLUMNS = sql.raw("id, account_id, number, issued_on, due_on, net_cents, vat_cents, currency, status, created_at, updated_at");

export interface InvoiceFilter { account_id?: string; status?: "draft" | "issued" | "paid" | "overdue" | "void" }

export const invoiceRepo = {
  async list(f: InvoiceFilter, page: { after?: Cursor; limit?: number; offset?: number }, tx: Tx = db) {
    const limit = page.limit ?? 50;
    const rows = await tx.many<Invoice>(sql`
      select ${COLUMNS} from invoices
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

  get(id: string, tx: Tx = db): Promise<Invoice | null> {
    return tx.maybeOne<Invoice>(sql`select ${COLUMNS} from invoices where id = ${id} and deleted_at is null`);
  },

  findByIdempotencyKey(key: string, tx: Tx = db): Promise<Invoice | null> {
    return tx.maybeOne<Invoice>(sql`
      select ${COLUMNS} from invoices
      where idempotency_key = ${key} and created_at > now() - interval '24 hours'`);
  },

  insert(input: InvoiceCreate, idempotencyKey: string | null, tx: Tx = db): Promise<Invoice> {
    return tx.one<Invoice>(sql`
      insert into invoices (account_id, number, issued_on, due_on, net_cents, vat_cents, currency, status, idempotency_key)
      values (${input.account_id}, ${input.number}, ${input.issued_on}, ${input.due_on}, ${input.net_cents}, ${input.vat_cents}, ${input.currency}, 'draft', ${idempotencyKey})
      returning ${COLUMNS}`);
  },

  update(id: string, patch: InvoicePatch, tx: Tx = db): Promise<Invoice | null> {
    return tx.maybeOne<Invoice>(sql`
      update invoices set ${sql.assignments(patch)}, updated_at = now()
      where id = ${id} and deleted_at is null
      returning ${COLUMNS}`);
  },
  async setStatus(id: string, from: Invoice["status"], to: Invoice["status"], tx: Tx = db): Promise<Invoice> {
    const row = await tx.maybeOne<Invoice>(sql`
      update invoices set status = ${to}, updated_at = now()
      where id = ${id} and status = ${from} and deleted_at is null
      returning ${COLUMNS}`);
    if (!row) throw new ConcurrencyError("invoice", id);
    return row;
  },

  async softDelete(id: string, tx: Tx = db): Promise<boolean> {
    const r = await tx.query(sql`update invoices set deleted_at = now() where id = ${id} and deleted_at is null`);
    return r.rowCount === 1;
  },
};

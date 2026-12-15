import { sql, db, type Tx, ConcurrencyError } from "@quillon/db";
import type { Cursor } from "@quillon/http";
import type { Category, CategoryCreate, CategoryPatch } from "../domain/category.js";

const COLUMNS = sql.raw("id, key, label_key, group_key, icon, sort_order, created_at, updated_at");

export interface CategoryFilter {  }

export const categoryRepo = {
  async list(f: CategoryFilter, page: { after?: Cursor; limit?: number; offset?: number }, tx: Tx = db) {
    const limit = page.limit ?? 50;
    const rows = await tx.many<Category>(sql`
      select ${COLUMNS} from categories
      where deleted_at is null

      ${page.after ? sql`and (created_at, id) < (${page.after.ts}, ${page.after.id})` : sql``}
      order by created_at desc, id desc
      limit ${limit + 1} offset ${page.offset ?? 0}`);
    const more = rows.length > limit;
    const items = more ? rows.slice(0, limit) : rows;
    const tail = items.at(-1);
    return { rows: items, last: more && tail ? { ts: tail.created_at, id: tail.id } : null };
  },

  get(id: string, tx: Tx = db): Promise<Category | null> {
    return tx.maybeOne<Category>(sql`select ${COLUMNS} from categories where id = ${id} and deleted_at is null`);
  },

  findByIdempotencyKey(key: string, tx: Tx = db): Promise<Category | null> {
    return tx.maybeOne<Category>(sql`
      select ${COLUMNS} from categories
      where idempotency_key = ${key} and created_at > now() - interval '24 hours'`);
  },

  insert(input: CategoryCreate, idempotencyKey: string | null, tx: Tx = db): Promise<Category> {
    return tx.one<Category>(sql`
      insert into categories (key, label_key, group_key, icon, sort_order, idempotency_key)
      values (${input.key}, ${input.label_key}, ${input.group_key}, ${input.icon}, ${input.sort_order}, ${idempotencyKey})
      returning ${COLUMNS}`);
  },

  update(id: string, patch: CategoryPatch, tx: Tx = db): Promise<Category | null> {
    return tx.maybeOne<Category>(sql`
      update categories set ${sql.assignments(patch)}, updated_at = now()
      where id = ${id} and deleted_at is null
      returning ${COLUMNS}`);
  },

  async softDelete(id: string, tx: Tx = db): Promise<boolean> {
    const r = await tx.query(sql`update categories set deleted_at = now() where id = ${id} and deleted_at is null`);
    return r.rowCount === 1;
  },
};

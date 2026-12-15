import { sql, db, type Tx, ConcurrencyError } from "@quillon/db";
import type { Cursor } from "@quillon/http";
import type { Queue, QueueCreate, QueuePatch } from "../domain/queue.js";

const COLUMNS = sql.raw("id, name, skill_id, target_answer_seconds, max_wait_seconds, status, created_at, updated_at");

export interface QueueFilter { status?: "open" | "closed" | "overflow" }

export const queueRepo = {
  async list(f: QueueFilter, page: { after?: Cursor; limit?: number; offset?: number }, tx: Tx = db) {
    const limit = page.limit ?? 50;
    const rows = await tx.many<Queue>(sql`
      select ${COLUMNS} from queues
      where deleted_at is null
      ${f.status ? sql`and status = ${f.status}` : sql``}
      ${page.after ? sql`and (created_at, id) < (${page.after.ts}, ${page.after.id})` : sql``}
      order by created_at desc, id desc
      limit ${limit + 1} offset ${page.offset ?? 0}`);
    const more = rows.length > limit;
    const items = more ? rows.slice(0, limit) : rows;
    const tail = items.at(-1);
    return { rows: items, last: more && tail ? { ts: tail.created_at, id: tail.id } : null };
  },

  get(id: string, tx: Tx = db): Promise<Queue | null> {
    return tx.maybeOne<Queue>(sql`select ${COLUMNS} from queues where id = ${id} and deleted_at is null`);
  },

  findByIdempotencyKey(key: string, tx: Tx = db): Promise<Queue | null> {
    return tx.maybeOne<Queue>(sql`
      select ${COLUMNS} from queues
      where idempotency_key = ${key} and created_at > now() - interval '24 hours'`);
  },

  insert(input: QueueCreate, idempotencyKey: string | null, tx: Tx = db): Promise<Queue> {
    return tx.one<Queue>(sql`
      insert into queues (name, skill_id, target_answer_seconds, max_wait_seconds, status, idempotency_key)
      values (${input.name}, ${input.skill_id}, ${input.target_answer_seconds}, ${input.max_wait_seconds}, 'open', ${idempotencyKey})
      returning ${COLUMNS}`);
  },

  update(id: string, patch: QueuePatch, tx: Tx = db): Promise<Queue | null> {
    return tx.maybeOne<Queue>(sql`
      update queues set ${sql.assignments(patch)}, updated_at = now()
      where id = ${id} and deleted_at is null
      returning ${COLUMNS}`);
  },
  async setStatus(id: string, from: Queue["status"], to: Queue["status"], tx: Tx = db): Promise<Queue> {
    const row = await tx.maybeOne<Queue>(sql`
      update queues set status = ${to}, updated_at = now()
      where id = ${id} and status = ${from} and deleted_at is null
      returning ${COLUMNS}`);
    if (!row) throw new ConcurrencyError("queue", id);
    return row;
  },

  async softDelete(id: string, tx: Tx = db): Promise<boolean> {
    const r = await tx.query(sql`update queues set deleted_at = now() where id = ${id} and deleted_at is null`);
    return r.rowCount === 1;
  },
};

import { sql, db, type Tx, ConcurrencyError } from "@quillon/db";
import type { Cursor } from "@quillon/http";
import type { Plan, PlanCreate, PlanPatch } from "../domain/plan.js";

const COLUMNS = sql.raw("id, merchant_agreement_id, profile_id, principal_cents, currency, instalment_count, frequency, first_due_on, status, created_at, updated_at");

export interface PlanFilter { merchant_agreement_id?: string; profile_id?: string; frequency?: "biweekly" | "monthly"; status?: "draft" | "active" | "completed" | "defaulted" | "closed" }

export const planRepo = {
  async list(f: PlanFilter, page: { after?: Cursor; limit?: number; offset?: number }, tx: Tx = db) {
    const limit = page.limit ?? 50;
    const rows = await tx.many<Plan>(sql`
      select ${COLUMNS} from plans
      where deleted_at is null
      ${f.merchant_agreement_id ? sql`and merchant_agreement_id = ${f.merchant_agreement_id}` : sql``}
      ${f.profile_id ? sql`and profile_id = ${f.profile_id}` : sql``}
      ${f.frequency ? sql`and frequency = ${f.frequency}` : sql``}
      ${f.status ? sql`and status = ${f.status}` : sql``}
      ${page.after ? sql`and (created_at, id) < (${page.after.ts}, ${page.after.id})` : sql``}
      order by created_at desc, id desc
      limit ${limit + 1} offset ${page.offset ?? 0}`);
    const more = rows.length > limit;
    const items = more ? rows.slice(0, limit) : rows;
    const tail = items.at(-1);
    return { rows: items, last: more && tail ? { ts: tail.created_at, id: tail.id } : null };
  },

  get(id: string, tx: Tx = db): Promise<Plan | null> {
    return tx.maybeOne<Plan>(sql`select ${COLUMNS} from plans where id = ${id} and deleted_at is null`);
  },

  findByIdempotencyKey(key: string, tx: Tx = db): Promise<Plan | null> {
    return tx.maybeOne<Plan>(sql`
      select ${COLUMNS} from plans
      where idempotency_key = ${key} and created_at > now() - interval '24 hours'`);
  },

  insert(input: PlanCreate, idempotencyKey: string | null, tx: Tx = db): Promise<Plan> {
    return tx.one<Plan>(sql`
      insert into plans (merchant_agreement_id, profile_id, principal_cents, currency, instalment_count, frequency, first_due_on, status, idempotency_key)
      values (${input.merchant_agreement_id}, ${input.profile_id}, ${input.principal_cents}, ${input.currency}, ${input.instalment_count}, ${input.frequency}, ${input.first_due_on}, 'draft', ${idempotencyKey})
      returning ${COLUMNS}`);
  },

  update(id: string, patch: PlanPatch, tx: Tx = db): Promise<Plan | null> {
    return tx.maybeOne<Plan>(sql`
      update plans set ${sql.assignments(patch)}, updated_at = now()
      where id = ${id} and deleted_at is null
      returning ${COLUMNS}`);
  },
  async setStatus(id: string, from: Plan["status"], to: Plan["status"], tx: Tx = db): Promise<Plan> {
    const row = await tx.maybeOne<Plan>(sql`
      update plans set status = ${to}, updated_at = now()
      where id = ${id} and status = ${from} and deleted_at is null
      returning ${COLUMNS}`);
    if (!row) throw new ConcurrencyError("plan", id);
    return row;
  },

  async softDelete(id: string, tx: Tx = db): Promise<boolean> {
    const r = await tx.query(sql`update plans set deleted_at = now() where id = ${id} and deleted_at is null`);
    return r.rowCount === 1;
  },
};

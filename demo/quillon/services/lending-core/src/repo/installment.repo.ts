import { createRepository, sql } from "@quillon/db";
import type { Installment, InstallmentCreate, InstallmentPatch } from "../domain/installment.js";

/** `lending_core.installments` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const installmentRepo = createRepository<Installment, InstallmentCreate, InstallmentPatch>({
  table: "lending_core.installments",
  columns: ["id", "plan_id", "sequence", "due_on", "amount_cents", "paid_cents", "paid_at", "status", "created_at", "updated_at"],
  filters: ["plan_id", "status"],
  json: [],
  immutable: ["plan_id", "sequence"],
  statusColumn: "status",
}).extend((r) => ({
  /** Rows whose due_on falls on or before `cutoff`; used by the scheduler job of this service. */
  listDue(cutoff: string, limit = 500) {
    return r.tx.many<Installment>(sql`
      select ${r.columns} from lending_core.installments
      where due_on is not null and due_on <= ${cutoff} and status in ('scheduled', 'due') and deleted_at is null
      order by due_on asc
      limit ${limit}`);
  },
}));

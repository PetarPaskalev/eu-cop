import { createRepository, sql } from "@quillon/db";
import type { Budget, BudgetCreate, BudgetPatch } from "../domain/budget.js";

/** `budgeting.budgets` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const budgetRepo = createRepository<Budget, BudgetCreate, BudgetPatch>({
  table: "budgeting.budgets",
  columns: ["id", "profile_id", "month", "total_cents", "currency", "rollover", "status", "created_at", "updated_at"],
  filters: ["profile_id", "status"],
  json: [],
  immutable: ["profile_id", "currency"],
  statusColumn: "status",
}).extend((r) => ({
  /** Everything owned by one profile_id, newest first (support tooling and data-subject requests). */
  listByOwner(ownerId: string, limit = 200) {
    return r.tx.many<Budget>(sql`
      select ${r.columns} from budgeting.budgets
      where profile_id = ${ownerId} and deleted_at is null
      order by created_at desc
      limit ${limit}`);
  },
}));

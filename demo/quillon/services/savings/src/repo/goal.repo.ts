import { createRepository, sql } from "@quillon/db";
import type { Goal, GoalCreate, GoalPatch } from "../domain/goal.js";

/** `savings.goals` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const goalRepo = createRepository<Goal, GoalCreate, GoalPatch>({
  table: "savings.goals",
  columns: ["id", "profile_id", "name", "target_cents", "saved_cents", "currency", "target_date", "status", "created_at", "updated_at"],
  filters: ["profile_id", "status"],
  json: [],
  immutable: ["profile_id", "currency"],
  statusColumn: "status",
}).extend((r) => ({
  /** Rows whose target_date falls on or before `cutoff`; used by the scheduler job of this service. */
  listDue(cutoff: string, limit = 500) {
    return r.tx.many<Goal>(sql`
      select ${r.columns} from savings.goals
      where target_date is not null and target_date <= ${cutoff} and status in ('active', 'reached') and deleted_at is null
      order by target_date asc
      limit ${limit}`);
  },
  /** Everything owned by one profile_id, newest first (support tooling and data-subject requests). */
  listByOwner(ownerId: string, limit = 200) {
    return r.tx.many<Goal>(sql`
      select ${r.columns} from savings.goals
      where profile_id = ${ownerId} and deleted_at is null
      order by created_at desc
      limit ${limit}`);
  },
}));

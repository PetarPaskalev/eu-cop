import { createRepository, sql } from "@quillon/db";
import type { Payout, PayoutCreate, PayoutPatch } from "../domain/payout.js";

/** `claims.payouts` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const payoutRepo = createRepository<Payout, PayoutCreate, PayoutPatch>({
  table: "claims.payouts",
  columns: ["id", "claim_id", "amount_cents", "iban", "scheduled_on", "paid_at", "status", "created_at", "updated_at"],
  filters: ["claim_id", "status"],
  json: [],
  immutable: ["claim_id"],
  statusColumn: "status",
}).extend((r) => ({
  /** Rows whose scheduled_on falls on or before `cutoff`; used by the scheduler job of this service. */
  listDue(cutoff: string, limit = 500) {
    return r.tx.many<Payout>(sql`
      select ${r.columns} from claims.payouts
      where scheduled_on is not null and scheduled_on <= ${cutoff} and status in ('scheduled', 'sent') and deleted_at is null
      order by scheduled_on asc
      limit ${limit}`);
  },
}));

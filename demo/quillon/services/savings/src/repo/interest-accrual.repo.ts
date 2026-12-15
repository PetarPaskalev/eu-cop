import { createRepository } from "@quillon/db";
import type { InterestAccrual, InterestAccrualCreate, InterestAccrualPatch } from "../domain/interest-accrual.js";

/** `savings.interest_accruals` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const interestAccrualRepo = createRepository<InterestAccrual, InterestAccrualCreate, InterestAccrualPatch>({
  table: "savings.interest_accruals",
  columns: ["id", "vault_id", "accrual_date", "rate_bps", "amount_cents", "currency", "posted", "created_at", "updated_at"],
  filters: ["vault_id"],
  json: [],
  immutable: ["vault_id", "currency"],
  statusColumn: null,
});

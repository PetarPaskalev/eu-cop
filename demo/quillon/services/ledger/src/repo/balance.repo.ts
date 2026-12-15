import { createRepository } from "@quillon/db";
import type { Balance, BalanceCreate, BalancePatch } from "../domain/balance.js";

/** `ledger.balances` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const balanceRepo = createRepository<Balance, BalanceCreate, BalancePatch>({
  table: "ledger.balances",
  columns: ["id", "ledger_account_id", "as_of", "available_cents", "booked_cents", "currency", "created_at", "updated_at"],
  filters: ["ledger_account_id"],
  json: [],
  immutable: ["ledger_account_id", "currency"],
  statusColumn: null,
});

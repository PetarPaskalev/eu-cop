import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { BalanceCreate, BalancePatch } from "../domain/balance.js";
import { balanceRepo } from "../repo/balance.repo.js";

// Timestamps are always stored in UTC; presentation converts to the profile's time zone.
export default crudRoutes({
  service: "ledger",
  resource: "balances",
  repo: balanceRepo,
  create: BalanceCreate,
  patch: BalancePatch,
  filters: z.object({
    ledger_account_id: z.string().uuid().optional(),
  }),
  events: { created: "ledger.balance.created", updated: "ledger.balance.updated" },
  deletable: false, // immutable records (ADR-0013, ADR-0040)
});

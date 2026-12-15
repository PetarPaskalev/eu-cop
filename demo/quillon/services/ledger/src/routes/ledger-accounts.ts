import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { LedgerAccountCreate, LedgerAccountPatch, LedgerAccountStatus, assertTransition } from "../domain/ledger-account.js";
import { ledgerAccountRepo } from "../repo/ledger-account.repo.js";

// Timestamps are always stored in UTC; presentation converts to the profile's time zone.
export default crudRoutes({
  service: "ledger",
  resource: "ledger-accounts",
  repo: ledgerAccountRepo,
  create: LedgerAccountCreate,
  patch: LedgerAccountPatch,
  filters: z.object({
    kind: z.enum(["asset", "liability", "equity", "income", "expense"]).optional(),
    status: z.enum(["open", "closed"]).optional(),
  }),
  events: { created: "ledger.ledger_account.created", updated: "ledger.ledger_account.updated" },
  transitions: { schema: LedgerAccountStatus, assert: assertTransition, event: "ledger.ledger_account.status_changed" },
  deletable: false, // immutable records (ADR-0013, ADR-0040)
});

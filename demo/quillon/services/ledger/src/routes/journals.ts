import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { JournalCreate, JournalPatch, JournalStatus, assertTransition } from "../domain/journal.js";
import { journalRepo } from "../repo/journal.repo.js";

// NOTE: list endpoints never return soft-deleted rows; use the audit-log service for history.
export default crudRoutes({
  service: "ledger",
  resource: "journals",
  repo: journalRepo,
  create: JournalCreate,
  patch: JournalPatch,
  filters: z.object({
    source: z.enum(["payments", "cards", "lending", "billing", "fx", "manual"]).optional(),
    status: z.enum(["pending", "posted", "reversed"]).optional(),
  }),
  events: { created: "ledger.journal.created", updated: "ledger.journal.updated" },
  transitions: { schema: JournalStatus, assert: assertTransition, event: "ledger.journal.status_changed" },
  deletable: false, // immutable records (ADR-0013, ADR-0040)
});

import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { EntryCreate, EntryPatch } from "../domain/entry.js";
import { entryRepo } from "../repo/entry.repo.js";

// Timestamps are always stored in UTC; presentation converts to the profile's time zone.
export default crudRoutes({
  service: "ledger",
  resource: "entries",
  repo: entryRepo,
  create: EntryCreate,
  patch: EntryPatch,
  filters: z.object({
    journal_id: z.string().uuid().optional(),
    ledger_account_id: z.string().uuid().optional(),
    direction: z.enum(["debit", "credit"]).optional(),
  }),
  events: { created: "ledger.entry.created", updated: "ledger.entry.updated" },
  deletable: false, // immutable records (ADR-0013, ADR-0040)
});

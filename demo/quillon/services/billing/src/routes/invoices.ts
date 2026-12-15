import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { problem } from "@quillon/errors";
import { InvoiceCreate, InvoicePatch, InvoiceStatus, assertTransition } from "../domain/invoice.js";
import { invoiceRepo } from "../repo/invoice.repo.js";

// Timestamps are always stored in UTC; presentation converts to the profile's time zone.
export default crudRoutes({
  service: "billing",
  resource: "invoices",
  repo: invoiceRepo,
  create: InvoiceCreate,
  patch: InvoicePatch,
  filters: z.object({
    account_id: z.string().uuid().optional(),
    status: z.enum(["draft", "issued", "paid", "overdue", "void"]).optional(),
  }),
  events: { created: "billing.invoice.created", updated: "billing.invoice.updated" },
  beforeCreate: async (input) => {
    // QL-3153: reject amounts above the per-request ceiling before touching the database.
    if (typeof input.net_cents === "number" && Math.abs(input.net_cents) > 100_000_000) {
      throw problem(422, "amount_too_large", "net_cents exceeds the per-request ceiling");
    }
    return input;
  },
  transitions: { schema: InvoiceStatus, assert: assertTransition, event: "billing.invoice.status_changed" },
  deletable: true,
});

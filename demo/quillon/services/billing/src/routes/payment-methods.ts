import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { PaymentMethodCreate, PaymentMethodPatch, PaymentMethodStatus, assertTransition } from "../domain/payment-method.js";
import { paymentMethodRepo } from "../repo/payment-method.repo.js";

// Mutations publish through the outbox (ADR-0005), so the event is only emitted after commit.
export default crudRoutes({
  service: "billing",
  resource: "payment-methods",
  repo: paymentMethodRepo,
  create: PaymentMethodCreate,
  patch: PaymentMethodPatch,
  filters: z.object({
    profile_id: z.string().uuid().optional(),
    kind: z.enum(["sepa_debit", "card", "wallet"]).optional(),
    status: z.enum(["active", "expired", "removed"]).optional(),
  }),
  events: { created: "billing.payment_method.created", updated: "billing.payment_method.updated" },
  transitions: { schema: PaymentMethodStatus, assert: assertTransition, event: "billing.payment_method.status_changed" },
  deletable: true,
});

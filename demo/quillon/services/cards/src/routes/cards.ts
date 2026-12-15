import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { CardCreate, CardPatch, CardStatus, assertTransition } from "../domain/card.js";
import { cardRepo } from "../repo/card.repo.js";

// Mutations publish through the outbox (ADR-0005), so the event is only emitted after commit.
export default crudRoutes({
  service: "cards",
  resource: "cards",
  repo: cardRepo,
  create: CardCreate,
  patch: CardPatch,
  filters: z.object({
    account_id: z.string().uuid().optional(),
    product: z.enum(["debit_virtual", "debit_physical", "debit_metal"]).optional(),
    status: z.enum(["ordered", "active", "frozen", "blocked", "expired"]).optional(),
  }),
  events: { created: "cards.card.created", updated: "cards.card.updated" },
  transitions: { schema: CardStatus, assert: assertTransition, event: "cards.card.status_changed" },
  deletable: true,
});

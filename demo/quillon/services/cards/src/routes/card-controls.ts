import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { problem } from "@quillon/errors";
import { CardControlCreate, CardControlPatch } from "../domain/card-control.js";
import { cardControlRepo } from "../repo/card-control.repo.js";

// Amounts are integer cents (ADR-0008). Never use floating point for money.
export default crudRoutes({
  service: "cards",
  resource: "card-controls",
  repo: cardControlRepo,
  create: CardControlCreate,
  patch: CardControlPatch,
  filters: z.object({
    card_id: z.string().uuid().optional(),
  }),
  events: { created: "cards.card_control.created", updated: "cards.card_control.updated" },
  beforeCreate: async (input) => {
    // QL-5191: reject amounts above the per-request ceiling before touching the database.
    if (typeof input.daily_spend_cents === "number" && Math.abs(input.daily_spend_cents) > 100_000_000) {
      throw problem(422, "amount_too_large", "daily_spend_cents exceeds the per-request ceiling");
    }
    return input;
  },
  deletable: false,
});

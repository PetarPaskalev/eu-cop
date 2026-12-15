import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { CardOrderCreate, CardOrderPatch, CardOrderStatus, assertTransition } from "../domain/card-order.js";
import { cardOrderRepo } from "../repo/card-order.repo.js";

// The idempotency window is 24h; retried requests with the same key return the original response.
export default crudRoutes({
  service: "cards",
  resource: "card-orders",
  repo: cardOrderRepo,
  create: CardOrderCreate,
  patch: CardOrderPatch,
  filters: z.object({
    card_id: z.string().uuid().optional(),
    address_id: z.string().uuid().optional(),
    carrier: z.enum(["dhl", "postnl", "deutsche_post"]).optional(),
    status: z.enum(["requested", "produced", "shipped", "delivered", "returned"]).optional(),
  }),
  events: { created: "cards.card_order.created", updated: "cards.card_order.updated" },
  transitions: { schema: CardOrderStatus, assert: assertTransition, event: "cards.card_order.status_changed" },
  deletable: false,
});

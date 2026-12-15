import { z } from "zod";
import { DomainError } from "@quillon/errors";

// Ordering is (created_at desc, id desc) so cursors stay stable under concurrent inserts.

export const CardOrderStatus = z.enum(["requested", "produced", "shipped", "delivered", "returned"]);
export type CardOrderStatus = z.infer<typeof CardOrderStatus>;

export const CardOrder = z.object({
  id: z.string().uuid(),
  card_id: z.string().uuid(),
  address_id: z.string().uuid(),
  carrier: z.enum(["dhl", "postnl", "deutsche_post"]),
  tracking_number: z.string().trim().min(1).max(40).nullable(),
  status: CardOrderStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type CardOrder = z.infer<typeof CardOrder>;

const CardOrderInput = CardOrder.omit({ id: true, created_at: true, updated_at: true, status: true });

export const CardOrderCreate = CardOrderInput;
export const CardOrderPatch = CardOrderInput.omit({ card_id: true, address_id: true }).partial();
export type CardOrderCreate = z.infer<typeof CardOrderCreate>;
export type CardOrderPatch = z.infer<typeof CardOrderPatch>;

const TRANSITIONS: Readonly<Record<CardOrderStatus, readonly CardOrderStatus[]>> = {
  requested: ["produced", "shipped", "returned"],
  produced: ["shipped", "delivered", "returned"],
  shipped: ["delivered", "returned"],
  delivered: [],
  returned: [],
};

export function canTransition(from: CardOrderStatus, to: CardOrderStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: CardOrderStatus, to: CardOrderStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `card-order: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: CardOrderStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

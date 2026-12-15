import { z } from "zod";
import { DomainError } from "@quillon/errors";

// Amounts are integer cents (ADR-0008). Never use floating point for money.

export const DeliveryStatus = z.enum(["queued", "sent", "delivered", "bounced", "failed"]);
export type DeliveryStatus = z.infer<typeof DeliveryStatus>;

export const Delivery = z.object({
  id: z.string().uuid(),
  channel_id: z.string().uuid(),
  profile_id: z.string().uuid(),
  template_key: z.string().trim().min(1).max(80),
  attempted_at: z.string().datetime({ offset: true }),
  provider_ref: z.string().trim().min(1).max(80).nullable(),
  status: DeliveryStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Delivery = z.infer<typeof Delivery>;

const DeliveryInput = Delivery.omit({ id: true, created_at: true, updated_at: true, status: true });

export const DeliveryCreate = DeliveryInput;
export const DeliveryPatch = DeliveryInput.omit({ channel_id: true, profile_id: true }).partial();
export type DeliveryCreate = z.infer<typeof DeliveryCreate>;
export type DeliveryPatch = z.infer<typeof DeliveryPatch>;

const TRANSITIONS: Readonly<Record<DeliveryStatus, readonly DeliveryStatus[]>> = {
  queued: ["sent", "delivered", "failed"],
  sent: ["delivered", "bounced", "failed"],
  delivered: ["bounced", "failed"],
  bounced: [],
  failed: [],
};

export function canTransition(from: DeliveryStatus, to: DeliveryStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: DeliveryStatus, to: DeliveryStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `delivery: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: DeliveryStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

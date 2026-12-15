import { z } from "zod";
import { DomainError } from "@quillon/errors";

// Keep field names aligned with openapi/billing.yaml — the contract tests diff both.

export const PaymentMethodStatus = z.enum(["active", "expired", "removed"]);
export type PaymentMethodStatus = z.infer<typeof PaymentMethodStatus>;

export const PaymentMethod = z.object({
  id: z.string().uuid(),
  profile_id: z.string().uuid(),
  kind: z.enum(["sepa_debit", "card", "wallet"]),
  iban_last4: z.string().regex(/^\d{4}$/),
  holder_name: z.string().trim().min(1).max(120),
  mandate_reference: z.string().trim().min(1).max(35).nullable(),
  is_default: z.boolean(),
  status: PaymentMethodStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type PaymentMethod = z.infer<typeof PaymentMethod>;

const PaymentMethodInput = PaymentMethod.omit({ id: true, created_at: true, updated_at: true, status: true });

export const PaymentMethodCreate = PaymentMethodInput;
export const PaymentMethodPatch = PaymentMethodInput.omit({ profile_id: true }).partial();
export type PaymentMethodCreate = z.infer<typeof PaymentMethodCreate>;
export type PaymentMethodPatch = z.infer<typeof PaymentMethodPatch>;

const TRANSITIONS: Readonly<Record<PaymentMethodStatus, readonly PaymentMethodStatus[]>> = {
  active: ["expired", "removed"],
  expired: ["removed"],
  removed: [],
};

export function canTransition(from: PaymentMethodStatus, to: PaymentMethodStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: PaymentMethodStatus, to: PaymentMethodStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `payment-method: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: PaymentMethodStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

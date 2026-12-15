import { z } from "zod";
import { DomainError } from "@quillon/errors";

// The idempotency window is 24h; retried requests with the same key return the original response.

export const CardStatus = z.enum(["ordered", "active", "frozen", "blocked", "expired"]);
export type CardStatus = z.infer<typeof CardStatus>;

export const Card = z.object({
  id: z.string().uuid(),
  account_id: z.string().uuid(),
  product: z.enum(["debit_virtual", "debit_physical", "debit_metal"]),
  last4: z.string().regex(/^\d{4}$/),
  expiry_month: z.number().int().min(1).max(12),
  expiry_year: z.number().int().nonnegative(),
  network: z.enum(["mastercard", "visa"]),
  status: CardStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Card = z.infer<typeof Card>;

const CardInput = Card.omit({ id: true, created_at: true, updated_at: true, status: true });

function checkCard(v: Partial<z.infer<typeof CardInput>>, ctx: z.RefinementCtx) {
  if (v.expiry_year !== undefined && v.expiry_year < new Date().getUTCFullYear()) ctx.addIssue({ code: "custom", path: ["expiry_year"], message: "card_expired" });
}

export const CardCreate = CardInput.superRefine(checkCard);
export const CardPatch = CardInput.omit({ account_id: true }).partial().superRefine(checkCard);
export type CardCreate = z.infer<typeof CardCreate>;
export type CardPatch = z.infer<typeof CardPatch>;

const TRANSITIONS: Readonly<Record<CardStatus, readonly CardStatus[]>> = {
  ordered: ["active", "frozen", "expired"],
  active: ["frozen", "blocked", "expired"],
  frozen: ["blocked", "expired"],
  blocked: [],
  expired: [],
};

export function canTransition(from: CardStatus, to: CardStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: CardStatus, to: CardStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `card: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: CardStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

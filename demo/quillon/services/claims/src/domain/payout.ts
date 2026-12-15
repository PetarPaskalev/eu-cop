import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { compactIban, isValidIban } from "@quillon/ids";
import { IsoDate } from "@quillon/dates";

// Timestamps are always stored in UTC; presentation converts to the profile's time zone.

export const PayoutStatus = z.enum(["scheduled", "sent", "returned", "failed"]);
export type PayoutStatus = z.infer<typeof PayoutStatus>;

export const Payout = z.object({
  id: z.string().uuid(),
  claim_id: z.string().uuid(),
  amount_cents: z.number().int().safe(),
  iban: z.string().transform(compactIban).refine(isValidIban, "invalid_iban"),
  scheduled_on: IsoDate,
  paid_at: z.string().datetime({ offset: true }).nullable(),
  status: PayoutStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Payout = z.infer<typeof Payout>;

const PayoutInput = Payout.omit({ id: true, created_at: true, updated_at: true, status: true });

function checkPayout(v: Partial<z.infer<typeof PayoutInput>>, ctx: z.RefinementCtx) {
  if (v.amount_cents !== undefined && v.amount_cents < 0) ctx.addIssue({ code: "custom", path: ["amount_cents"], message: "negative_amount" });
}

export const PayoutCreate = PayoutInput.superRefine(checkPayout);
export const PayoutPatch = PayoutInput.omit({ claim_id: true }).partial().superRefine(checkPayout);
export type PayoutCreate = z.infer<typeof PayoutCreate>;
export type PayoutPatch = z.infer<typeof PayoutPatch>;

const TRANSITIONS: Readonly<Record<PayoutStatus, readonly PayoutStatus[]>> = {
  scheduled: ["sent", "returned", "failed"],
  sent: ["returned", "failed"],
  returned: [],
  failed: [],
};

export function canTransition(from: PayoutStatus, to: PayoutStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: PayoutStatus, to: PayoutStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `payout: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: PayoutStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

import { z } from "zod";
import { DomainError } from "@quillon/errors";

// The idempotency window is 24h; retried requests with the same key return the original response.

export const ReferralPayoutStatus = z.enum(["pending", "paid", "clawed_back"]);
export type ReferralPayoutStatus = z.infer<typeof ReferralPayoutStatus>;

export const ReferralPayout = z.object({
  id: z.string().uuid(),
  referral_code_id: z.string().uuid(),
  referee_profile_id: z.string().uuid(),
  amount_cents: z.number().int().safe(),
  paid_at: z.string().datetime({ offset: true }).nullable(),
  status: ReferralPayoutStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type ReferralPayout = z.infer<typeof ReferralPayout>;

const ReferralPayoutInput = ReferralPayout.omit({ id: true, created_at: true, updated_at: true, status: true });

function checkReferralPayout(v: Partial<z.infer<typeof ReferralPayoutInput>>, ctx: z.RefinementCtx) {
  if (v.amount_cents !== undefined && v.amount_cents < 0) ctx.addIssue({ code: "custom", path: ["amount_cents"], message: "negative_amount" });
}

export const ReferralPayoutCreate = ReferralPayoutInput.superRefine(checkReferralPayout);
export const ReferralPayoutPatch = ReferralPayoutInput.omit({ referral_code_id: true, referee_profile_id: true }).partial().superRefine(checkReferralPayout);
export type ReferralPayoutCreate = z.infer<typeof ReferralPayoutCreate>;
export type ReferralPayoutPatch = z.infer<typeof ReferralPayoutPatch>;

const TRANSITIONS: Readonly<Record<ReferralPayoutStatus, readonly ReferralPayoutStatus[]>> = {
  pending: ["paid", "clawed_back"],
  paid: ["clawed_back"],
  clawed_back: [],
};

export function canTransition(from: ReferralPayoutStatus, to: ReferralPayoutStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: ReferralPayoutStatus, to: ReferralPayoutStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `referral-payout: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: ReferralPayoutStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

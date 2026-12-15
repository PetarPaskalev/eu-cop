import { z } from "zod";
import { DomainError } from "@quillon/errors";

// Timestamps are always stored in UTC; presentation converts to the profile's time zone.

export const RedemptionStatus = z.enum(["pending", "credited", "reversed"]);
export type RedemptionStatus = z.infer<typeof RedemptionStatus>;

export const Redemption = z.object({
  id: z.string().uuid(),
  profile_id: z.string().uuid(),
  rule_id: z.string().uuid(),
  transaction_id: z.string().uuid(),
  amount_cents: z.number().int().safe(),
  credited_at: z.string().datetime({ offset: true }).nullable(),
  status: RedemptionStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Redemption = z.infer<typeof Redemption>;

const RedemptionInput = Redemption.omit({ id: true, created_at: true, updated_at: true, status: true });

function checkRedemption(v: Partial<z.infer<typeof RedemptionInput>>, ctx: z.RefinementCtx) {
  if (v.amount_cents !== undefined && v.amount_cents < 0) ctx.addIssue({ code: "custom", path: ["amount_cents"], message: "negative_amount" });
}

export const RedemptionCreate = RedemptionInput.superRefine(checkRedemption);
export const RedemptionPatch = RedemptionInput.omit({ profile_id: true, rule_id: true, transaction_id: true }).partial().superRefine(checkRedemption);
export type RedemptionCreate = z.infer<typeof RedemptionCreate>;
export type RedemptionPatch = z.infer<typeof RedemptionPatch>;

const TRANSITIONS: Readonly<Record<RedemptionStatus, readonly RedemptionStatus[]>> = {
  pending: ["credited", "reversed"],
  credited: ["reversed"],
  reversed: [],
};

export function canTransition(from: RedemptionStatus, to: RedemptionStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: RedemptionStatus, to: RedemptionStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `redemption: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: RedemptionStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

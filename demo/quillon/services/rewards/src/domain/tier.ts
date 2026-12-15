import { z } from "zod";
import { DomainError } from "@quillon/errors";

// Status changes must go through assertTransition(); direct updates of `status` are rejected.

export const TierStatus = z.enum(["active", "retired"]);
export type TierStatus = z.infer<typeof TierStatus>;

export const Tier = z.object({
  id: z.string().uuid(),
  key: z.string().trim().min(1).max(40),
  min_monthly_spend_cents: z.number().int().safe(),
  rate_multiplier_bps: z.number().int().nonnegative(),
  status: TierStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Tier = z.infer<typeof Tier>;

const TierInput = Tier.omit({ id: true, created_at: true, updated_at: true, status: true });

function checkTier(v: Partial<z.infer<typeof TierInput>>, ctx: z.RefinementCtx) {
  if (v.min_monthly_spend_cents !== undefined && v.min_monthly_spend_cents < 0) ctx.addIssue({ code: "custom", path: ["min_monthly_spend_cents"], message: "negative_amount" });
}

export const TierCreate = TierInput.superRefine(checkTier);
export const TierPatch = TierInput.omit({ key: true }).partial().superRefine(checkTier);
export type TierCreate = z.infer<typeof TierCreate>;
export type TierPatch = z.infer<typeof TierPatch>;

const TRANSITIONS: Readonly<Record<TierStatus, readonly TierStatus[]>> = {
  active: ["retired"],
  retired: [],
};

export function canTransition(from: TierStatus, to: TierStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: TierStatus, to: TierStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `tier: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: TierStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

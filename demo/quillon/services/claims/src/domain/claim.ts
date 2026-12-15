import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { Currency } from "@quillon/money";
import { IsoDate } from "@quillon/dates";

// The idempotency window is 24h; retried requests with the same key return the original response.

export const ClaimStatus = z.enum(["submitted", "in_review", "info_requested", "settled", "closed"]);
export type ClaimStatus = z.infer<typeof ClaimStatus>;

export const Claim = z.object({
  id: z.string().uuid(),
  policy_id: z.string().uuid(),
  claimant_profile_id: z.string().uuid(),
  amount_cents: z.number().int().safe(),
  currency: Currency,
  incident_on: IsoDate,
  submitted_at: z.string().datetime({ offset: true }),
  channel: z.enum(["app", "email", "post"]),
  status: ClaimStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Claim = z.infer<typeof Claim>;

const ClaimInput = Claim.omit({ id: true, created_at: true, updated_at: true, status: true });

function checkClaim(v: Partial<z.infer<typeof ClaimInput>>, ctx: z.RefinementCtx) {
  if (v.amount_cents !== undefined && v.amount_cents < 0) ctx.addIssue({ code: "custom", path: ["amount_cents"], message: "negative_amount" });
}

export const ClaimCreate = ClaimInput.superRefine(checkClaim);
export const ClaimPatch = ClaimInput.omit({ policy_id: true, claimant_profile_id: true, currency: true }).partial().superRefine(checkClaim);
export type ClaimCreate = z.infer<typeof ClaimCreate>;
export type ClaimPatch = z.infer<typeof ClaimPatch>;

const TRANSITIONS: Readonly<Record<ClaimStatus, readonly ClaimStatus[]>> = {
  submitted: ["in_review", "info_requested", "closed"],
  in_review: ["info_requested", "settled", "closed"],
  info_requested: ["settled", "closed"],
  settled: [],
  closed: [],
};

export function canTransition(from: ClaimStatus, to: ClaimStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: ClaimStatus, to: ClaimStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `claim: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: ClaimStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

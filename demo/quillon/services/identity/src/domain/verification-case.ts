import { z } from "zod";
import { DomainError } from "@quillon/errors";

// The idempotency window is 24h; retried requests with the same key return the original response.

export const VerificationCaseStatus = z.enum(["open", "awaiting_customer", "in_review", "passed", "failed", "expired"]);
export type VerificationCaseStatus = z.infer<typeof VerificationCaseStatus>;

export const VerificationCase = z.object({
  id: z.string().uuid(),
  profile_id: z.string().uuid(),
  level: z.enum(["basic", "enhanced"]),
  opened_at: z.string().datetime({ offset: true }),
  closed_at: z.string().datetime({ offset: true }).nullable(),
  reviewer_id: z.string().uuid().nullable(),
  status: VerificationCaseStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type VerificationCase = z.infer<typeof VerificationCase>;

const VerificationCaseInput = VerificationCase.omit({ id: true, created_at: true, updated_at: true, status: true });

function checkVerificationCase(v: Partial<z.infer<typeof VerificationCaseInput>>, ctx: z.RefinementCtx) {
  if (v.opened_at && v.closed_at && v.closed_at < v.opened_at) ctx.addIssue({ code: "custom", path: ["closed_at"], message: "closed_at_before_opened_at" });
}

export const VerificationCaseCreate = VerificationCaseInput.superRefine(checkVerificationCase);
export const VerificationCasePatch = VerificationCaseInput.omit({ profile_id: true }).partial().superRefine(checkVerificationCase);
export type VerificationCaseCreate = z.infer<typeof VerificationCaseCreate>;
export type VerificationCasePatch = z.infer<typeof VerificationCasePatch>;

const TRANSITIONS: Readonly<Record<VerificationCaseStatus, readonly VerificationCaseStatus[]>> = {
  open: ["awaiting_customer", "in_review", "expired"],
  awaiting_customer: ["in_review", "passed", "expired"],
  in_review: ["passed", "failed", "expired"],
  passed: ["failed", "expired"],
  failed: [],
  expired: [],
};

export function canTransition(from: VerificationCaseStatus, to: VerificationCaseStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: VerificationCaseStatus, to: VerificationCaseStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `verification-case: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: VerificationCaseStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

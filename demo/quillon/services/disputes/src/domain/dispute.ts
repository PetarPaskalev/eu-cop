import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { Currency } from "@quillon/money";

// Status changes must go through assertTransition(); direct updates of `status` are rejected.

export const DisputeStatus = z.enum(["open", "evidence_required", "submitted", "won", "lost", "closed"]);
export type DisputeStatus = z.infer<typeof DisputeStatus>;

export const Dispute = z.object({
  id: z.string().uuid(),
  transaction_id: z.string().uuid(),
  profile_id: z.string().uuid(),
  reason: z.enum(["not_received", "not_as_described", "duplicate", "unrecognised"]),
  amount_cents: z.number().int().safe(),
  currency: Currency,
  opened_at: z.string().datetime({ offset: true }),
  status: DisputeStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Dispute = z.infer<typeof Dispute>;

const DisputeInput = Dispute.omit({ id: true, created_at: true, updated_at: true, status: true });

function checkDispute(v: Partial<z.infer<typeof DisputeInput>>, ctx: z.RefinementCtx) {
  if (v.amount_cents !== undefined && v.amount_cents < 0) ctx.addIssue({ code: "custom", path: ["amount_cents"], message: "negative_amount" });
}

export const DisputeCreate = DisputeInput.superRefine(checkDispute);
export const DisputePatch = DisputeInput.omit({ transaction_id: true, profile_id: true, currency: true }).partial().superRefine(checkDispute);
export type DisputeCreate = z.infer<typeof DisputeCreate>;
export type DisputePatch = z.infer<typeof DisputePatch>;

const TRANSITIONS: Readonly<Record<DisputeStatus, readonly DisputeStatus[]>> = {
  open: ["evidence_required", "submitted", "closed"],
  evidence_required: ["submitted", "won", "closed"],
  submitted: ["won", "lost", "closed"],
  won: ["lost", "closed"],
  lost: [],
  closed: [],
};

export function canTransition(from: DisputeStatus, to: DisputeStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: DisputeStatus, to: DisputeStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `dispute: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: DisputeStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

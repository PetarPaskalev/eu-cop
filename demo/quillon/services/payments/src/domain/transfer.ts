import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { Currency } from "@quillon/money";

// The idempotency window is 24h; retried requests with the same key return the original response.

export const TransferStatus = z.enum(["created", "screening", "submitted", "executed", "returned", "failed"]);
export type TransferStatus = z.infer<typeof TransferStatus>;

export const Transfer = z.object({
  id: z.string().uuid(),
  source_account_id: z.string().uuid(),
  beneficiary_id: z.string().uuid(),
  amount_cents: z.number().int().safe(),
  currency: Currency,
  reference: z.string().trim().min(1).max(140),
  scheme: z.enum(["sepa_ct", "sepa_inst", "internal"]),
  executed_at: z.string().datetime({ offset: true }).nullable(),
  status: TransferStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Transfer = z.infer<typeof Transfer>;

const TransferInput = Transfer.omit({ id: true, created_at: true, updated_at: true, status: true });

function checkTransfer(v: Partial<z.infer<typeof TransferInput>>, ctx: z.RefinementCtx) {
  if (v.amount_cents !== undefined && v.amount_cents < 0) ctx.addIssue({ code: "custom", path: ["amount_cents"], message: "negative_amount" });
}

export const TransferCreate = TransferInput.superRefine(checkTransfer);
export const TransferPatch = TransferInput.omit({ source_account_id: true, beneficiary_id: true, currency: true }).partial().superRefine(checkTransfer);
export type TransferCreate = z.infer<typeof TransferCreate>;
export type TransferPatch = z.infer<typeof TransferPatch>;

const TRANSITIONS: Readonly<Record<TransferStatus, readonly TransferStatus[]>> = {
  created: ["screening", "submitted", "failed"],
  screening: ["submitted", "executed", "failed"],
  submitted: ["executed", "returned", "failed"],
  executed: ["returned", "failed"],
  returned: [],
  failed: [],
};

export function canTransition(from: TransferStatus, to: TransferStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: TransferStatus, to: TransferStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `transfer: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: TransferStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { IsoDate } from "@quillon/dates";

// Ordering is (created_at desc, id desc) so cursors stay stable under concurrent inserts.

export const InstallmentStatus = z.enum(["scheduled", "due", "paid", "late", "waived"]);
export type InstallmentStatus = z.infer<typeof InstallmentStatus>;

export const Installment = z.object({
  id: z.string().uuid(),
  plan_id: z.string().uuid(),
  sequence: z.number().int().nonnegative(),
  due_on: IsoDate,
  amount_cents: z.number().int().safe(),
  paid_cents: z.number().int().safe(),
  paid_at: z.string().datetime({ offset: true }).nullable(),
  status: InstallmentStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Installment = z.infer<typeof Installment>;

const InstallmentInput = Installment.omit({ id: true, created_at: true, updated_at: true, status: true });

function checkInstallment(v: Partial<z.infer<typeof InstallmentInput>>, ctx: z.RefinementCtx) {
  if (v.amount_cents !== undefined && v.amount_cents < 0) ctx.addIssue({ code: "custom", path: ["amount_cents"], message: "negative_amount" });
  if (v.paid_cents !== undefined && v.paid_cents < 0) ctx.addIssue({ code: "custom", path: ["paid_cents"], message: "negative_amount" });
  if (v.paid_cents !== undefined && v.amount_cents !== undefined && v.paid_cents > v.amount_cents) ctx.addIssue({ code: "custom", path: ["paid_cents"], message: "overpaid" });
}

export const InstallmentCreate = InstallmentInput.superRefine(checkInstallment);
export const InstallmentPatch = InstallmentInput.omit({ plan_id: true, sequence: true }).partial().superRefine(checkInstallment);
export type InstallmentCreate = z.infer<typeof InstallmentCreate>;
export type InstallmentPatch = z.infer<typeof InstallmentPatch>;

const TRANSITIONS: Readonly<Record<InstallmentStatus, readonly InstallmentStatus[]>> = {
  scheduled: ["due", "paid", "waived"],
  due: ["paid", "late", "waived"],
  paid: ["late", "waived"],
  late: [],
  waived: [],
};

export function canTransition(from: InstallmentStatus, to: InstallmentStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: InstallmentStatus, to: InstallmentStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `installment: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: InstallmentStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

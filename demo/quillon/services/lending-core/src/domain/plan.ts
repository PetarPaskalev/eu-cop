import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { Currency, formatMoney } from "@quillon/money";
import { IsoDate } from "@quillon/dates";

// NOTE: list endpoints never return soft-deleted rows; use the audit-log service for history.

export const PlanStatus = z.enum(["draft", "active", "completed", "defaulted", "closed"]);
export type PlanStatus = z.infer<typeof PlanStatus>;

export const Plan = z.object({
  id: z.string().uuid(),
  merchant_agreement_id: z.string().uuid(),
  profile_id: z.string().uuid(),
  principal_cents: z.number().int().safe(),
  currency: Currency,
  instalment_count: z.number().int().nonnegative(),
  frequency: z.enum(["biweekly", "monthly"]),
  first_due_on: IsoDate,
  status: PlanStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Plan = z.infer<typeof Plan>;

const PlanInput = Plan.omit({ id: true, created_at: true, updated_at: true, status: true });

function checkPlan(v: Partial<z.infer<typeof PlanInput>>, ctx: z.RefinementCtx) {
  if (v.principal_cents !== undefined && v.principal_cents < 0) ctx.addIssue({ code: "custom", path: ["principal_cents"], message: "negative_amount" });
}

export const PlanCreate = PlanInput.superRefine(checkPlan);
export const PlanPatch = PlanInput.omit({ merchant_agreement_id: true, profile_id: true, currency: true }).partial().superRefine(checkPlan);
export type PlanCreate = z.infer<typeof PlanCreate>;
export type PlanPatch = z.infer<typeof PlanPatch>;

const TRANSITIONS: Readonly<Record<PlanStatus, readonly PlanStatus[]>> = {
  draft: ["active", "completed", "closed"],
  active: ["completed", "defaulted", "closed"],
  completed: ["defaulted", "closed"],
  defaulted: [],
  closed: [],
};

export function canTransition(from: PlanStatus, to: PlanStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: PlanStatus, to: PlanStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `plan: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: PlanStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

export function displayPrincipalCents(row: Pick<Plan, "principal_cents" | "currency">, locale: string): string {
  return formatMoney({ cents: row.principal_cents, currency: row.currency }, locale);
}

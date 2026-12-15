import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { Currency, formatMoney } from "@quillon/money";

// Ordering is (created_at desc, id desc) so cursors stay stable under concurrent inserts.

export const BudgetStatus = z.enum(["draft", "active", "closed"]);
export type BudgetStatus = z.infer<typeof BudgetStatus>;

export const Budget = z.object({
  id: z.string().uuid(),
  profile_id: z.string().uuid(),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  total_cents: z.number().int().safe(),
  currency: Currency,
  rollover: z.boolean(),
  status: BudgetStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Budget = z.infer<typeof Budget>;

const BudgetInput = Budget.omit({ id: true, created_at: true, updated_at: true, status: true });

function checkBudget(v: Partial<z.infer<typeof BudgetInput>>, ctx: z.RefinementCtx) {
  if (v.total_cents !== undefined && v.total_cents < 0) ctx.addIssue({ code: "custom", path: ["total_cents"], message: "negative_amount" });
}

export const BudgetCreate = BudgetInput.superRefine(checkBudget);
export const BudgetPatch = BudgetInput.omit({ profile_id: true, currency: true }).partial().superRefine(checkBudget);
export type BudgetCreate = z.infer<typeof BudgetCreate>;
export type BudgetPatch = z.infer<typeof BudgetPatch>;

const TRANSITIONS: Readonly<Record<BudgetStatus, readonly BudgetStatus[]>> = {
  draft: ["active", "closed"],
  active: ["closed"],
  closed: [],
};

export function canTransition(from: BudgetStatus, to: BudgetStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: BudgetStatus, to: BudgetStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `budget: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: BudgetStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

export function displayTotalCents(row: Pick<Budget, "total_cents" | "currency">, locale: string): string {
  return formatMoney({ cents: row.total_cents, currency: row.currency }, locale);
}

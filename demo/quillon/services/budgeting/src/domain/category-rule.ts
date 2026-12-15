import { z } from "zod";
import { DomainError } from "@quillon/errors";

// Timestamps are always stored in UTC; presentation converts to the profile's time zone.

export const CategoryRuleStatus = z.enum(["active", "disabled"]);
export type CategoryRuleStatus = z.infer<typeof CategoryRuleStatus>;

export const CategoryRule = z.object({
  id: z.string().uuid(),
  profile_id: z.string().uuid(),
  match_field: z.enum(["merchant", "description", "iban"]),
  pattern: z.string().trim().min(1).max(120),
  category_id: z.string().uuid(),
  priority: z.number().int().nonnegative(),
  status: CategoryRuleStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type CategoryRule = z.infer<typeof CategoryRule>;

const CategoryRuleInput = CategoryRule.omit({ id: true, created_at: true, updated_at: true, status: true });

export const CategoryRuleCreate = CategoryRuleInput;
export const CategoryRulePatch = CategoryRuleInput.omit({ profile_id: true, category_id: true }).partial();
export type CategoryRuleCreate = z.infer<typeof CategoryRuleCreate>;
export type CategoryRulePatch = z.infer<typeof CategoryRulePatch>;

const TRANSITIONS: Readonly<Record<CategoryRuleStatus, readonly CategoryRuleStatus[]>> = {
  active: ["disabled"],
  disabled: [],
};

export function canTransition(from: CategoryRuleStatus, to: CategoryRuleStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: CategoryRuleStatus, to: CategoryRuleStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `category-rule: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: CategoryRuleStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

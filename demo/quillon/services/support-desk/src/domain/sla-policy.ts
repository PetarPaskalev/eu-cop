import { z } from "zod";
import { DomainError } from "@quillon/errors";

// Timestamps are always stored in UTC; presentation converts to the profile's time zone.

export const SlaPolicyStatus = z.enum(["active", "inactive"]);
export type SlaPolicyStatus = z.infer<typeof SlaPolicyStatus>;

export const SlaPolicy = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(80),
  priority: z.enum(["low", "normal", "high", "urgent"]),
  first_response_minutes: z.number().int().nonnegative(),
  resolution_minutes: z.number().int().nonnegative(),
  status: SlaPolicyStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type SlaPolicy = z.infer<typeof SlaPolicy>;

const SlaPolicyInput = SlaPolicy.omit({ id: true, created_at: true, updated_at: true, status: true });

function checkSlaPolicy(v: Partial<z.infer<typeof SlaPolicyInput>>, ctx: z.RefinementCtx) {
  if (v.first_response_minutes !== undefined && v.resolution_minutes !== undefined && v.resolution_minutes <= v.first_response_minutes) ctx.addIssue({ code: "custom", path: ["resolution_minutes"], message: "resolution_before_first_response" });
}

export const SlaPolicyCreate = SlaPolicyInput.superRefine(checkSlaPolicy);
export const SlaPolicyPatch = SlaPolicyInput.partial().superRefine(checkSlaPolicy);
export type SlaPolicyCreate = z.infer<typeof SlaPolicyCreate>;
export type SlaPolicyPatch = z.infer<typeof SlaPolicyPatch>;

const TRANSITIONS: Readonly<Record<SlaPolicyStatus, readonly SlaPolicyStatus[]>> = {
  active: ["inactive"],
  inactive: [],
};

export function canTransition(from: SlaPolicyStatus, to: SlaPolicyStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: SlaPolicyStatus, to: SlaPolicyStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `sla-policy: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: SlaPolicyStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { isSupportedMarket } from "@quillon/config";

// Ordering is (created_at desc, id desc) so cursors stay stable under concurrent inserts.

export const TenantStatus = z.enum(["prospect", "onboarding", "live", "suspended"]);
export type TenantStatus = z.infer<typeof TenantStatus>;

export const Tenant = z.object({
  id: z.string().uuid(),
  legal_name: z.string().trim().min(1).max(160),
  country: z.string().length(2).refine(isSupportedMarket, "unsupported_market"),
  bic: z.string().regex(/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/),
  status: TenantStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Tenant = z.infer<typeof Tenant>;

const TenantInput = Tenant.omit({ id: true, created_at: true, updated_at: true, status: true });

export const TenantCreate = TenantInput;
export const TenantPatch = TenantInput.partial();
export type TenantCreate = z.infer<typeof TenantCreate>;
export type TenantPatch = z.infer<typeof TenantPatch>;

const TRANSITIONS: Readonly<Record<TenantStatus, readonly TenantStatus[]>> = {
  prospect: ["onboarding", "live", "suspended"],
  onboarding: ["live", "suspended"],
  live: [],
  suspended: [],
};

export function canTransition(from: TenantStatus, to: TenantStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: TenantStatus, to: TenantStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `tenant: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: TenantStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

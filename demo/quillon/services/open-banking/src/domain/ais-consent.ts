import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { IsoDate } from "@quillon/dates";

// The idempotency window is 24h; retried requests with the same key return the original response.

export const AisConsentStatus = z.enum(["valid", "expired", "revoked"]);
export type AisConsentStatus = z.infer<typeof AisConsentStatus>;

export const AisConsent = z.object({
  id: z.string().uuid(),
  connection_id: z.string().uuid(),
  granted_at: z.string().datetime({ offset: true }),
  valid_until: IsoDate,
  scopes: z.array(z.string()).max(64),
  status: AisConsentStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type AisConsent = z.infer<typeof AisConsent>;

const AisConsentInput = AisConsent.omit({ id: true, created_at: true, updated_at: true, status: true });

export const AisConsentCreate = AisConsentInput;
export const AisConsentPatch = AisConsentInput.omit({ connection_id: true }).partial();
export type AisConsentCreate = z.infer<typeof AisConsentCreate>;
export type AisConsentPatch = z.infer<typeof AisConsentPatch>;

const TRANSITIONS: Readonly<Record<AisConsentStatus, readonly AisConsentStatus[]>> = {
  valid: ["expired", "revoked"],
  expired: ["revoked"],
  revoked: [],
};

export function canTransition(from: AisConsentStatus, to: AisConsentStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: AisConsentStatus, to: AisConsentStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `ais-consent: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: AisConsentStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

export function isPastValidUntil(row: Pick<AisConsent, "valid_until">, now: Date = new Date()): boolean {
  return row.valid_until != null && new Date(row.valid_until).getTime() < now.getTime();
}

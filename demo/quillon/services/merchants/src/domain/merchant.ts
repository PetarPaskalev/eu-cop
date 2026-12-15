import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { isSupportedMarket } from "@quillon/config";

// Keep field names aligned with openapi/merchants.yaml — the contract tests diff both.

export const MerchantStatus = z.enum(["unverified", "verified", "merged"]);
export type MerchantStatus = z.infer<typeof MerchantStatus>;

export const Merchant = z.object({
  id: z.string().uuid(),
  display_name: z.string().trim().min(1).max(120),
  legal_name: z.string().trim().min(1).max(160),
  mcc: z.string().regex(/^\d{4}$/),
  country: z.string().length(2).refine(isSupportedMarket, "unsupported_market"),
  website: z.string().url().nullable(),
  status: MerchantStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Merchant = z.infer<typeof Merchant>;

const MerchantInput = Merchant.omit({ id: true, created_at: true, updated_at: true, status: true });

export const MerchantCreate = MerchantInput;
export const MerchantPatch = MerchantInput.partial();
export type MerchantCreate = z.infer<typeof MerchantCreate>;
export type MerchantPatch = z.infer<typeof MerchantPatch>;

const TRANSITIONS: Readonly<Record<MerchantStatus, readonly MerchantStatus[]>> = {
  unverified: ["verified", "merged"],
  verified: ["merged"],
  merged: [],
};

export function canTransition(from: MerchantStatus, to: MerchantStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: MerchantStatus, to: MerchantStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `merchant: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: MerchantStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

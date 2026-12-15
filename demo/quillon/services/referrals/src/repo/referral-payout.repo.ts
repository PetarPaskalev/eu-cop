import { createRepository } from "@quillon/db";
import type { ReferralPayout, ReferralPayoutCreate, ReferralPayoutPatch } from "../domain/referral-payout.js";

/** `referrals.referral_payouts` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const referralPayoutRepo = createRepository<ReferralPayout, ReferralPayoutCreate, ReferralPayoutPatch>({
  table: "referrals.referral_payouts",
  columns: ["id", "referral_code_id", "referee_profile_id", "amount_cents", "paid_at", "status", "created_at", "updated_at"],
  filters: ["referral_code_id", "referee_profile_id", "status"],
  json: [],
  immutable: ["referral_code_id", "referee_profile_id"],
  statusColumn: "status",
});

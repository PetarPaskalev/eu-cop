import { createRepository, sql } from "@quillon/db";
import type { ReferralCode, ReferralCodeCreate, ReferralCodePatch } from "../domain/referral-code.js";

/** `referrals.referral_codes` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const referralCodeRepo = createRepository<ReferralCode, ReferralCodeCreate, ReferralCodePatch>({
  table: "referrals.referral_codes",
  columns: ["id", "profile_id", "code", "max_uses", "uses", "expires_on", "status", "created_at", "updated_at"],
  filters: ["profile_id", "status"],
  json: [],
  immutable: ["profile_id", "code"],
  statusColumn: "status",
}).extend((r) => ({
  /** Everything owned by one profile_id, newest first (support tooling and data-subject requests). */
  listByOwner(ownerId: string, limit = 200) {
    return r.tx.many<ReferralCode>(sql`
      select ${r.columns} from referrals.referral_codes
      where profile_id = ${ownerId} and deleted_at is null
      order by created_at desc
      limit ${limit}`);
  },
}));

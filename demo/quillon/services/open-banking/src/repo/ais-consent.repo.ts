import { createRepository, sql } from "@quillon/db";
import type { AisConsent, AisConsentCreate, AisConsentPatch } from "../domain/ais-consent.js";

/** `open_banking.ais_consents` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const aisConsentRepo = createRepository<AisConsent, AisConsentCreate, AisConsentPatch>({
  table: "open_banking.ais_consents",
  columns: ["id", "connection_id", "granted_at", "valid_until", "scopes", "status", "created_at", "updated_at"],
  filters: ["connection_id", "status"],
  json: ["scopes"],
  immutable: ["connection_id"],
  statusColumn: "status",
}).extend((r) => ({
  /** Rows whose valid_until falls on or before `cutoff`; used by the scheduler job of this service. */
  listDue(cutoff: string, limit = 500) {
    return r.tx.many<AisConsent>(sql`
      select ${r.columns} from open_banking.ais_consents
      where valid_until is not null and valid_until <= ${cutoff} and status in ('valid', 'expired') and deleted_at is null
      order by valid_until asc
      limit ${limit}`);
  },
}));

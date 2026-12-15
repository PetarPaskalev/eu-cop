import { createRepository, sql } from "@quillon/db";
import type { PaymentMethod, PaymentMethodCreate, PaymentMethodPatch } from "../domain/payment-method.js";

/** `billing.payment_methods` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const paymentMethodRepo = createRepository<PaymentMethod, PaymentMethodCreate, PaymentMethodPatch>({
  table: "billing.payment_methods",
  columns: ["id", "profile_id", "kind", "iban_last4", "holder_name", "mandate_reference", "is_default", "status", "created_at", "updated_at"],
  filters: ["profile_id", "kind", "status"],
  json: [],
  immutable: ["profile_id"],
  statusColumn: "status",
}).extend((r) => ({
  /** Everything owned by one profile_id, newest first (support tooling and data-subject requests). */
  listByOwner(ownerId: string, limit = 200) {
    return r.tx.many<PaymentMethod>(sql`
      select ${r.columns} from billing.payment_methods
      where profile_id = ${ownerId} and deleted_at is null
      order by created_at desc
      limit ${limit}`);
  },
}));

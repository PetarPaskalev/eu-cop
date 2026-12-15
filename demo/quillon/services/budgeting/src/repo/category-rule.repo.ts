import { createRepository, sql } from "@quillon/db";
import type { CategoryRule, CategoryRuleCreate, CategoryRulePatch } from "../domain/category-rule.js";

/** `budgeting.category_rules` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const categoryRuleRepo = createRepository<CategoryRule, CategoryRuleCreate, CategoryRulePatch>({
  table: "budgeting.category_rules",
  columns: ["id", "profile_id", "match_field", "pattern", "category_id", "priority", "status", "created_at", "updated_at"],
  filters: ["profile_id", "category_id", "match_field", "status"],
  json: [],
  immutable: ["profile_id", "category_id"],
  statusColumn: "status",
}).extend((r) => ({
  /** Everything owned by one profile_id, newest first (support tooling and data-subject requests). */
  listByOwner(ownerId: string, limit = 200) {
    return r.tx.many<CategoryRule>(sql`
      select ${r.columns} from budgeting.category_rules
      where profile_id = ${ownerId} and deleted_at is null
      order by created_at desc
      limit ${limit}`);
  },
}));

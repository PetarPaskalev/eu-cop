import { createRepository } from "@quillon/db";
import type { Macro, MacroCreate, MacroPatch } from "../domain/macro.js";

/** `support_desk.macros` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const macroRepo = createRepository<Macro, MacroCreate, MacroPatch>({
  table: "support_desk.macros",
  columns: ["id", "title", "body", "locale", "status", "created_at", "updated_at"],
  filters: ["status"],
  json: [],
  immutable: [],
  statusColumn: "status",
});

import { createRepository } from "@quillon/db";
import type { Template, TemplateCreate, TemplatePatch } from "../domain/template.js";

/** `engage.templates` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const templateRepo = createRepository<Template, TemplateCreate, TemplatePatch>({
  table: "engage.templates",
  columns: ["id", "key", "channel", "locale", "subject", "body", "version", "status", "created_at", "updated_at"],
  filters: ["channel", "status"],
  json: [],
  immutable: ["key", "version"],
  statusColumn: "status",
});

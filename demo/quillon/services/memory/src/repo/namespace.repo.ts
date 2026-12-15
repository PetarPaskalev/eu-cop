import { createRepository } from "@quillon/db";
import type { Namespace, NamespaceCreate, NamespacePatch } from "../domain/namespace.js";

/** `memory.namespaces` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const namespaceRepo = createRepository<Namespace, NamespaceCreate, NamespacePatch>({
  table: "memory.namespaces",
  columns: ["id", "name", "owner_team", "max_items", "status", "created_at", "updated_at"],
  filters: ["status"],
  json: [],
  immutable: [],
  statusColumn: "status",
});

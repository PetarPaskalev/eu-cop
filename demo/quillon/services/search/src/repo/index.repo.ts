import { createRepository } from "@quillon/db";
import type { Index, IndexCreate, IndexPatch } from "../domain/index.js";

/** `search.indices` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const indexRepo = createRepository<Index, IndexCreate, IndexPatch>({
  table: "search.indices",
  columns: ["id", "name", "alias", "shard_count", "replica_count", "status", "created_at", "updated_at"],
  filters: ["status"],
  json: [],
  immutable: [],
  statusColumn: "status",
});

import { createRepository } from "@quillon/db";
import type { EmbeddingModel, EmbeddingModelCreate, EmbeddingModelPatch } from "../domain/embedding-model.js";

/** `memory.embedding_models` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const embeddingModelRepo = createRepository<EmbeddingModel, EmbeddingModelCreate, EmbeddingModelPatch>({
  table: "memory.embedding_models",
  columns: ["id", "name", "dimensions", "distance", "status", "created_at", "updated_at"],
  filters: ["distance", "status"],
  json: [],
  immutable: [],
  statusColumn: "status",
});

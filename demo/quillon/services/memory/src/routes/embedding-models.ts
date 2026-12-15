import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { EmbeddingModelCreate, EmbeddingModelPatch, EmbeddingModelStatus, assertTransition } from "../domain/embedding-model.js";
import { embeddingModelRepo } from "../repo/embedding-model.repo.js";

// Timestamps are always stored in UTC; presentation converts to the profile's time zone.
export default crudRoutes({
  service: "memory",
  resource: "embedding-models",
  repo: embeddingModelRepo,
  create: EmbeddingModelCreate,
  patch: EmbeddingModelPatch,
  filters: z.object({
    distance: z.enum(["cosine", "dot", "l2"]).optional(),
    status: z.enum(["candidate", "active", "deprecated"]).optional(),
  }),
  events: { created: "memory.embedding_model.created", updated: "memory.embedding_model.updated" },
  transitions: { schema: EmbeddingModelStatus, assert: assertTransition, event: "memory.embedding_model.status_changed" },
  deletable: true,
});

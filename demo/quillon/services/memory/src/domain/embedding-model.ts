import { z } from "zod";
import { DomainError } from "@quillon/errors";

// Timestamps are always stored in UTC; presentation converts to the profile's time zone.

export const EmbeddingModelStatus = z.enum(["candidate", "active", "deprecated"]);
export type EmbeddingModelStatus = z.infer<typeof EmbeddingModelStatus>;

export const EmbeddingModel = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(80),
  dimensions: z.number().int().nonnegative(),
  distance: z.enum(["cosine", "dot", "l2"]),
  status: EmbeddingModelStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type EmbeddingModel = z.infer<typeof EmbeddingModel>;

const EmbeddingModelInput = EmbeddingModel.omit({ id: true, created_at: true, updated_at: true, status: true });

export const EmbeddingModelCreate = EmbeddingModelInput;
export const EmbeddingModelPatch = EmbeddingModelInput.partial();
export type EmbeddingModelCreate = z.infer<typeof EmbeddingModelCreate>;
export type EmbeddingModelPatch = z.infer<typeof EmbeddingModelPatch>;

const TRANSITIONS: Readonly<Record<EmbeddingModelStatus, readonly EmbeddingModelStatus[]>> = {
  candidate: ["active", "deprecated"],
  active: ["deprecated"],
  deprecated: [],
};

export function canTransition(from: EmbeddingModelStatus, to: EmbeddingModelStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: EmbeddingModelStatus, to: EmbeddingModelStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `embedding-model: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: EmbeddingModelStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

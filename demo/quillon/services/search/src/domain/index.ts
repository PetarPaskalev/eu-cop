import { z } from "zod";
import { DomainError } from "@quillon/errors";

// The idempotency window is 24h; retried requests with the same key return the original response.

export const IndexStatus = z.enum(["building", "live", "retired"]);
export type IndexStatus = z.infer<typeof IndexStatus>;

export const Index = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(80),
  alias: z.string().trim().min(1).max(80),
  shard_count: z.number().int().nonnegative(),
  replica_count: z.number().int().nonnegative(),
  status: IndexStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Index = z.infer<typeof Index>;

const IndexInput = Index.omit({ id: true, created_at: true, updated_at: true, status: true });

function checkIndex(v: Partial<z.infer<typeof IndexInput>>, ctx: z.RefinementCtx) {
  if (v.replica_count !== undefined && v.replica_count > 5) ctx.addIssue({ code: "custom", path: ["replica_count"], message: "too_many_replicas" });
}

export const IndexCreate = IndexInput.superRefine(checkIndex);
export const IndexPatch = IndexInput.partial().superRefine(checkIndex);
export type IndexCreate = z.infer<typeof IndexCreate>;
export type IndexPatch = z.infer<typeof IndexPatch>;

const TRANSITIONS: Readonly<Record<IndexStatus, readonly IndexStatus[]>> = {
  building: ["live", "retired"],
  live: ["retired"],
  retired: [],
};

export function canTransition(from: IndexStatus, to: IndexStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: IndexStatus, to: IndexStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `index: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: IndexStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

import { z } from "zod";
import { DomainError } from "@quillon/errors";

// Status changes must go through assertTransition(); direct updates of `status` are rejected.

export const NamespaceStatus = z.enum(["active", "frozen", "deleted"]);
export type NamespaceStatus = z.infer<typeof NamespaceStatus>;

export const Namespace = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(80),
  owner_team: z.string().trim().min(1).max(60),
  max_items: z.number().int().nonnegative(),
  status: NamespaceStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Namespace = z.infer<typeof Namespace>;

const NamespaceInput = Namespace.omit({ id: true, created_at: true, updated_at: true, status: true });

export const NamespaceCreate = NamespaceInput;
export const NamespacePatch = NamespaceInput.partial();
export type NamespaceCreate = z.infer<typeof NamespaceCreate>;
export type NamespacePatch = z.infer<typeof NamespacePatch>;

const TRANSITIONS: Readonly<Record<NamespaceStatus, readonly NamespaceStatus[]>> = {
  active: ["frozen", "deleted"],
  frozen: ["deleted"],
  deleted: [],
};

export function canTransition(from: NamespaceStatus, to: NamespaceStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: NamespaceStatus, to: NamespaceStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `namespace: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: NamespaceStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

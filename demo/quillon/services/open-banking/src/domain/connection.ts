import { z } from "zod";
import { DomainError } from "@quillon/errors";

// The idempotency window is 24h; retried requests with the same key return the original response.

export const ConnectionStatus = z.enum(["pending", "active", "expired", "revoked"]);
export type ConnectionStatus = z.infer<typeof ConnectionStatus>;

export const Connection = z.object({
  id: z.string().uuid(),
  profile_id: z.string().uuid(),
  institution_id: z.string().uuid(),
  external_ref: z.string().trim().min(1).max(80),
  last_synced_at: z.string().datetime({ offset: true }).nullable(),
  status: ConnectionStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Connection = z.infer<typeof Connection>;

const ConnectionInput = Connection.omit({ id: true, created_at: true, updated_at: true, status: true });

export const ConnectionCreate = ConnectionInput;
export const ConnectionPatch = ConnectionInput.omit({ profile_id: true, institution_id: true }).partial();
export type ConnectionCreate = z.infer<typeof ConnectionCreate>;
export type ConnectionPatch = z.infer<typeof ConnectionPatch>;

const TRANSITIONS: Readonly<Record<ConnectionStatus, readonly ConnectionStatus[]>> = {
  pending: ["active", "expired", "revoked"],
  active: ["expired", "revoked"],
  expired: [],
  revoked: [],
};

export function canTransition(from: ConnectionStatus, to: ConnectionStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: ConnectionStatus, to: ConnectionStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `connection: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: ConnectionStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

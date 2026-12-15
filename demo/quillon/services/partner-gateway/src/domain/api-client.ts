import { z } from "zod";
import { DomainError } from "@quillon/errors";

// The idempotency window is 24h; retried requests with the same key return the original response.

export const ApiClientStatus = z.enum(["active", "rotating", "revoked"]);
export type ApiClientStatus = z.infer<typeof ApiClientStatus>;

export const ApiClient = z.object({
  id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  client_name: z.string().trim().min(1).max(80),
  scopes: z.array(z.string()).max(64),
  rotated_at: z.string().datetime({ offset: true }).nullable(),
  status: ApiClientStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type ApiClient = z.infer<typeof ApiClient>;

const ApiClientInput = ApiClient.omit({ id: true, created_at: true, updated_at: true, status: true });

export const ApiClientCreate = ApiClientInput;
export const ApiClientPatch = ApiClientInput.omit({ tenant_id: true }).partial();
export type ApiClientCreate = z.infer<typeof ApiClientCreate>;
export type ApiClientPatch = z.infer<typeof ApiClientPatch>;

const TRANSITIONS: Readonly<Record<ApiClientStatus, readonly ApiClientStatus[]>> = {
  active: ["rotating", "revoked"],
  rotating: ["revoked"],
  revoked: [],
};

export function canTransition(from: ApiClientStatus, to: ApiClientStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: ApiClientStatus, to: ApiClientStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `api-client: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: ApiClientStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

import { z } from "zod";
import { DomainError } from "@quillon/errors";

// Mutations publish through the outbox (ADR-0005), so the event is only emitted after commit.

export const EndpointStatus = z.enum(["active", "paused", "disabled"]);
export type EndpointStatus = z.infer<typeof EndpointStatus>;

export const Endpoint = z.object({
  id: z.string().uuid(),
  owner_tenant_id: z.string().uuid(),
  url: z.string().url(),
  secret_ref: z.string().trim().min(1).max(80),
  event_types: z.array(z.string()).max(64),
  status: EndpointStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Endpoint = z.infer<typeof Endpoint>;

const EndpointInput = Endpoint.omit({ id: true, created_at: true, updated_at: true, status: true });

export const EndpointCreate = EndpointInput;
export const EndpointPatch = EndpointInput.omit({ owner_tenant_id: true }).partial();
export type EndpointCreate = z.infer<typeof EndpointCreate>;
export type EndpointPatch = z.infer<typeof EndpointPatch>;

const TRANSITIONS: Readonly<Record<EndpointStatus, readonly EndpointStatus[]>> = {
  active: ["paused", "disabled"],
  paused: ["disabled"],
  disabled: [],
};

export function canTransition(from: EndpointStatus, to: EndpointStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: EndpointStatus, to: EndpointStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `endpoint: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: EndpointStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

/** Shape returned to other services and the BFF; internal references stay inside this service. */
export function toPublic(row: Endpoint) {
  const { secret_ref, ...rest } = row;
  return rest;
}

import { z } from "zod";
import { DomainError } from "@quillon/errors";

// Amounts are integer cents (ADR-0008). Never use floating point for money.

export const SessionStatus = z.enum(["active", "expired", "revoked"]);
export type SessionStatus = z.infer<typeof SessionStatus>;

export const Session = z.object({
  id: z.string().uuid(),
  device_id: z.string().uuid(),
  profile_id: z.string().uuid(),
  auth_method: z.enum(["passkey", "password", "magic_link"]),
  expires_at: z.string().datetime({ offset: true }),
  revoked_at: z.string().datetime({ offset: true }).nullable(),
  status: SessionStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Session = z.infer<typeof Session>;

const SessionInput = Session.omit({ id: true, created_at: true, updated_at: true, status: true });

export const SessionCreate = SessionInput;
export const SessionPatch = SessionInput.omit({ device_id: true, profile_id: true }).partial();
export type SessionCreate = z.infer<typeof SessionCreate>;
export type SessionPatch = z.infer<typeof SessionPatch>;

const TRANSITIONS: Readonly<Record<SessionStatus, readonly SessionStatus[]>> = {
  active: ["expired", "revoked"],
  expired: ["revoked"],
  revoked: [],
};

export function canTransition(from: SessionStatus, to: SessionStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: SessionStatus, to: SessionStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `session: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: SessionStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

export function isPastExpiresAt(row: Pick<Session, "expires_at">, now: Date = new Date()): boolean {
  return row.expires_at != null && new Date(row.expires_at).getTime() < now.getTime();
}

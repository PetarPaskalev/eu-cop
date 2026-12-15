import { z } from "zod";
import { DomainError } from "@quillon/errors";

// Status changes must go through assertTransition(); direct updates of `status` are rejected.

export const AuditEvent = z.object({
  id: z.string().uuid(),
  actor_id: z.string().uuid(),
  actor_kind: z.enum(["staff", "service", "customer"]),
  action: z.string().trim().min(1).max(80),
  target_type: z.string().trim().min(1).max(60),
  target_id: z.string().uuid(),
  occurred_at: z.string().datetime({ offset: true }),
  metadata: z.record(z.string(), z.unknown()),
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type AuditEvent = z.infer<typeof AuditEvent>;

const AuditEventInput = AuditEvent.omit({ id: true, created_at: true, updated_at: true });

export const AuditEventCreate = AuditEventInput;
export const AuditEventPatch = AuditEventInput.omit({ actor_id: true, target_id: true }).partial();
export type AuditEventCreate = z.infer<typeof AuditEventCreate>;
export type AuditEventPatch = z.infer<typeof AuditEventPatch>;

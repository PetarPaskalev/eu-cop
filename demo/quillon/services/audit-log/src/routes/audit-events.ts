import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { AuditEventCreate, AuditEventPatch } from "../domain/audit-event.js";
import { auditEventRepo } from "../repo/audit-event.repo.js";

// Status changes must go through assertTransition(); direct updates of `status` are rejected.
export default crudRoutes({
  service: "audit-log",
  resource: "audit-events",
  repo: auditEventRepo,
  create: AuditEventCreate,
  patch: AuditEventPatch,
  filters: z.object({
    actor_id: z.string().uuid().optional(),
    target_id: z.string().uuid().optional(),
    actor_kind: z.enum(["staff", "service", "customer"]).optional(),
  }),
  events: { created: "audit_log.audit_event.created", updated: "audit_log.audit_event.updated" },
  deletable: false, // immutable records (ADR-0013, ADR-0040)
});

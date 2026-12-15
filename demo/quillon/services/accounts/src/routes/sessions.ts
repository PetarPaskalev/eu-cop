import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { SessionCreate, SessionPatch, SessionStatus, assertTransition } from "../domain/session.js";
import { sessionRepo } from "../repo/session.repo.js";

// Mutations publish through the outbox (ADR-0005), so the event is only emitted after commit.
export default crudRoutes({
  service: "accounts",
  resource: "sessions",
  repo: sessionRepo,
  create: SessionCreate,
  patch: SessionPatch,
  filters: z.object({
    device_id: z.string().uuid().optional(),
    profile_id: z.string().uuid().optional(),
    auth_method: z.enum(["passkey", "password", "magic_link"]).optional(),
    status: z.enum(["active", "expired", "revoked"]).optional(),
  }),
  events: { created: "accounts.session.created", updated: "accounts.session.updated" },
  transitions: { schema: SessionStatus, assert: assertTransition, event: "accounts.session.status_changed" },
  deletable: false,
});

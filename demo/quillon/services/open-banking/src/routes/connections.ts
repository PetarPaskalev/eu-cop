import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { ConnectionCreate, ConnectionPatch, ConnectionStatus, assertTransition } from "../domain/connection.js";
import { connectionRepo } from "../repo/connection.repo.js";

// The idempotency window is 24h; retried requests with the same key return the original response.
export default crudRoutes({
  service: "open-banking",
  resource: "connections",
  repo: connectionRepo,
  create: ConnectionCreate,
  patch: ConnectionPatch,
  filters: z.object({
    profile_id: z.string().uuid().optional(),
    institution_id: z.string().uuid().optional(),
    status: z.enum(["pending", "active", "expired", "revoked"]).optional(),
  }),
  events: { created: "open_banking.connection.created", updated: "open_banking.connection.updated" },
  transitions: { schema: ConnectionStatus, assert: assertTransition, event: "open_banking.connection.status_changed" },
  deletable: true,
});

import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { EndpointCreate, EndpointPatch, EndpointStatus, assertTransition } from "../domain/endpoint.js";
import { endpointRepo } from "../repo/endpoint.repo.js";

// Mutations publish through the outbox (ADR-0005), so the event is only emitted after commit.
export default crudRoutes({
  service: "webhooks",
  resource: "endpoints",
  repo: endpointRepo,
  create: EndpointCreate,
  patch: EndpointPatch,
  filters: z.object({
    owner_tenant_id: z.string().uuid().optional(),
    status: z.enum(["active", "paused", "disabled"]).optional(),
  }),
  events: { created: "webhooks.endpoint.created", updated: "webhooks.endpoint.updated" },
  transitions: { schema: EndpointStatus, assert: assertTransition, event: "webhooks.endpoint.status_changed" },
  deletable: true,
});

import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { ApiClientCreate, ApiClientPatch, ApiClientStatus, assertTransition } from "../domain/api-client.js";
import { apiClientRepo } from "../repo/api-client.repo.js";

// Amounts are integer cents (ADR-0008). Never use floating point for money.
export default crudRoutes({
  service: "partner-gateway",
  resource: "api-clients",
  repo: apiClientRepo,
  create: ApiClientCreate,
  patch: ApiClientPatch,
  filters: z.object({
    tenant_id: z.string().uuid().optional(),
    status: z.enum(["active", "rotating", "revoked"]).optional(),
  }),
  events: { created: "partner_gateway.api_client.created", updated: "partner_gateway.api_client.updated" },
  transitions: { schema: ApiClientStatus, assert: assertTransition, event: "partner_gateway.api_client.status_changed" },
  deletable: true,
});

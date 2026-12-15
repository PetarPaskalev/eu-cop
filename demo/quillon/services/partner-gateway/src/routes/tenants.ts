import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { TenantCreate, TenantPatch, TenantStatus, assertTransition } from "../domain/tenant.js";
import { tenantRepo } from "../repo/tenant.repo.js";

// Ordering is (created_at desc, id desc) so cursors stay stable under concurrent inserts.
export default crudRoutes({
  service: "partner-gateway",
  resource: "tenants",
  repo: tenantRepo,
  create: TenantCreate,
  patch: TenantPatch,
  filters: z.object({
    status: z.enum(["prospect", "onboarding", "live", "suspended"]).optional(),
  }),
  events: { created: "partner_gateway.tenant.created", updated: "partner_gateway.tenant.updated" },
  transitions: { schema: TenantStatus, assert: assertTransition, event: "partner_gateway.tenant.status_changed" },
  deletable: false,
});

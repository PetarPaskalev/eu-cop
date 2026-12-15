import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { ProfileCreate, ProfilePatch, ProfileStatus, assertTransition } from "../domain/profile.js";
import { profileRepo } from "../repo/profile.repo.js";

// Amounts are integer cents (ADR-0008). Never use floating point for money.
export default crudRoutes({
  service: "accounts",
  resource: "profiles",
  repo: profileRepo,
  create: ProfileCreate,
  patch: ProfilePatch,
  filters: z.object({
    customer_id: z.string().uuid().optional(),
    status: z.enum(["active", "suspended", "closed"]).optional(),
  }),
  events: { created: "accounts.profile.created", updated: "accounts.profile.updated" },
  transitions: { schema: ProfileStatus, assert: assertTransition, event: "accounts.profile.status_changed" },
  deletable: true,
});

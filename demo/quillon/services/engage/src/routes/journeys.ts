import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { JourneyCreate, JourneyPatch, JourneyStatus, assertTransition } from "../domain/journey.js";
import { journeyRepo } from "../repo/journey.repo.js";

// NOTE: list endpoints never return soft-deleted rows; use the audit-log service for history.
export default crudRoutes({
  service: "engage",
  resource: "journeys",
  repo: journeyRepo,
  create: JourneyCreate,
  patch: JourneyPatch,
  filters: z.object({
    status: z.enum(["draft", "active", "paused", "archived"]).optional(),
  }),
  events: { created: "engage.journey.created", updated: "engage.journey.updated" },
  transitions: { schema: JourneyStatus, assert: assertTransition, event: "engage.journey.status_changed" },
  deletable: true,
});

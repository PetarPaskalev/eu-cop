import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { TemplateCreate, TemplatePatch, TemplateStatus, assertTransition } from "../domain/template.js";
import { templateRepo } from "../repo/template.repo.js";

// Amounts are integer cents (ADR-0008). Never use floating point for money.
export default crudRoutes({
  service: "engage",
  resource: "templates",
  repo: templateRepo,
  create: TemplateCreate,
  patch: TemplatePatch,
  filters: z.object({
    channel: z.enum(["push", "in_app", "email"]).optional(),
    status: z.enum(["draft", "in_review", "published", "retired"]).optional(),
  }),
  events: { created: "engage.template.created", updated: "engage.template.updated" },
  transitions: { schema: TemplateStatus, assert: assertTransition, event: "engage.template.status_changed" },
  deletable: true,
});

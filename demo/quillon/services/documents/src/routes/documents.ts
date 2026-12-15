import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { DocumentCreate, DocumentPatch, DocumentStatus, assertTransition } from "../domain/document.js";
import { documentRepo } from "../repo/document.repo.js";

// Mutations publish through the outbox (ADR-0005), so the event is only emitted after commit.
export default crudRoutes({
  service: "documents",
  resource: "documents",
  repo: documentRepo,
  create: DocumentCreate,
  patch: DocumentPatch,
  filters: z.object({
    owner_profile_id: z.string().uuid().optional(),
    kind: z.enum(["statement", "policy_schedule", "tax_certificate", "contract"]).optional(),
    status: z.enum(["uploading", "available", "archived"]).optional(),
  }),
  events: { created: "documents.document.created", updated: "documents.document.updated" },
  transitions: { schema: DocumentStatus, assert: assertTransition, event: "documents.document.status_changed" },
  deletable: true,
});

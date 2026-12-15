import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { AisConsentCreate, AisConsentPatch, AisConsentStatus, assertTransition } from "../domain/ais-consent.js";
import { aisConsentRepo } from "../repo/ais-consent.repo.js";

// NOTE: list endpoints never return soft-deleted rows; use the audit-log service for history.
export default crudRoutes({
  service: "open-banking",
  resource: "ais-consents",
  repo: aisConsentRepo,
  create: AisConsentCreate,
  patch: AisConsentPatch,
  filters: z.object({
    connection_id: z.string().uuid().optional(),
    status: z.enum(["valid", "expired", "revoked"]).optional(),
  }),
  events: { created: "open_banking.ais_consent.created", updated: "open_banking.ais_consent.updated" },
  transitions: { schema: AisConsentStatus, assert: assertTransition, event: "open_banking.ais_consent.status_changed" },
  deletable: true,
});

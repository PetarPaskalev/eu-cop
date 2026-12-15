import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { ClaimNoteCreate, ClaimNotePatch } from "../domain/claim-note.js";
import { claimNoteRepo } from "../repo/claim-note.repo.js";

// Ordering is (created_at desc, id desc) so cursors stay stable under concurrent inserts.
export default crudRoutes({
  service: "claims",
  resource: "claim-notes",
  repo: claimNoteRepo,
  create: ClaimNoteCreate,
  patch: ClaimNotePatch,
  filters: z.object({
    claim_id: z.string().uuid().optional(),
    author_id: z.string().uuid().optional(),
    visibility: z.enum(["internal", "customer"]).optional(),
  }),
  events: { created: "claims.claim_note.created", updated: "claims.claim_note.updated" },
  deletable: false,
});

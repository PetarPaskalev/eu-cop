import { createRepository } from "@quillon/db";
import type { ClaimNote, ClaimNoteCreate, ClaimNotePatch } from "../domain/claim-note.js";

/** `claims.claim_notes` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const claimNoteRepo = createRepository<ClaimNote, ClaimNoteCreate, ClaimNotePatch>({
  table: "claims.claim_notes",
  columns: ["id", "claim_id", "author_id", "body", "visibility", "created_at", "updated_at"],
  filters: ["claim_id", "author_id", "visibility"],
  json: [],
  immutable: ["claim_id", "author_id"],
  statusColumn: null,
});

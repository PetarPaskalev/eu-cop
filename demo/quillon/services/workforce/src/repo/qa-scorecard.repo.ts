import { createRepository } from "@quillon/db";
import type { QaScorecard, QaScorecardCreate, QaScorecardPatch } from "../domain/qa-scorecard.js";

/** `workforce.qa_scorecards` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const qaScorecardRepo = createRepository<QaScorecard, QaScorecardCreate, QaScorecardPatch>({
  table: "workforce.qa_scorecards",
  columns: ["id", "staff_member_id", "call_record_id", "reviewer_id", "greeting_followed", "identity_verified", "resolution_correct", "script_adherence_pct", "notes", "status", "created_at", "updated_at"],
  filters: ["staff_member_id", "call_record_id", "status"],
  json: [],
  immutable: ["staff_member_id", "call_record_id", "reviewer_id"],
  statusColumn: "status",
});

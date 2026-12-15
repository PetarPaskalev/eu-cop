import { createRepository } from "@quillon/db";
import type { CallRecord, CallRecordCreate, CallRecordPatch } from "../domain/call-record.js";

/** `telephony.call_records` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const callRecordRepo = createRepository<CallRecord, CallRecordCreate, CallRecordPatch>({
  table: "telephony.call_records",
  columns: ["id", "number_id", "queue_id", "direction", "started_at", "ended_at", "duration_seconds", "disposition", "status", "created_at", "updated_at"],
  filters: ["number_id", "queue_id", "direction", "status"],
  json: [],
  immutable: ["number_id", "queue_id"],
  statusColumn: "status",
});

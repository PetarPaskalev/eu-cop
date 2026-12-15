import { createRepository } from "@quillon/db";
import type { StaffMember, StaffMemberCreate, StaffMemberPatch } from "../domain/staff-member.js";

/** `workforce.staff_members` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const staffMemberRepo = createRepository<StaffMember, StaffMemberCreate, StaffMemberPatch>({
  table: "workforce.staff_members",
  columns: ["id", "employee_number", "display_name", "site", "team", "started_on", "status", "created_at", "updated_at"],
  filters: ["site", "status"],
  json: [],
  immutable: ["employee_number"],
  statusColumn: "status",
});

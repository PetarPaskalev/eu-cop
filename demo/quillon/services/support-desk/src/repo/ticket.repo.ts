import { createRepository, sql } from "@quillon/db";
import type { Ticket, TicketCreate, TicketPatch } from "../domain/ticket.js";

/** `support_desk.tickets` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const ticketRepo = createRepository<Ticket, TicketCreate, TicketPatch>({
  table: "support_desk.tickets",
  columns: ["id", "requester_profile_id", "subject", "channel", "priority", "assignee_id", "status", "created_at", "updated_at"],
  filters: ["requester_profile_id", "channel", "status"],
  json: [],
  immutable: ["requester_profile_id"],
  statusColumn: "status",
}).extend((r) => ({
  /** Everything owned by one requester_profile_id, newest first (support tooling and data-subject requests). */
  listByOwner(ownerId: string, limit = 200) {
    return r.tx.many<Ticket>(sql`
      select ${r.columns} from support_desk.tickets
      where requester_profile_id = ${ownerId} and deleted_at is null
      order by created_at desc
      limit ${limit}`);
  },
}));

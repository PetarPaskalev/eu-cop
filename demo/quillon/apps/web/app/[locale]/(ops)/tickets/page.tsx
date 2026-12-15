import { requireStaff } from "@/lib/staff";
import { listTickets, listMacros, listSlaPolicies } from "@/lib/api/support-desk";
import { TicketTable } from "@/components/ops/tickets/TicketTable";
import { MacroTable } from "@/components/ops/tickets/MacroTable";
import { SlaPolicyTable } from "@/components/ops/tickets/SlaPolicyTable";

export const dynamic = "force-dynamic";

/** Ops console: Tickets. Staff only; every page view is written to the audit log by the BFF. */
export default async function OpsTicketsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff(["support-desk:read"]);
  const sp = await searchParams;
  const [tickets, macros, slaPolicies] = await Promise.all([
    listTickets({ status: sp.status, limit: "50" }),
    listMacros({ status: sp.status, limit: "50" }),
    listSlaPolicies({ status: sp.status, limit: "50" }),
  ]);
  return (
    <main className="q-ops">
      <h1>Tickets</h1>
      <TicketTable initial={tickets.items} nextCursor={tickets.next_cursor} onLoadMore={loadMoreTickets} />
      <MacroTable initial={macros.items} nextCursor={macros.next_cursor} onLoadMore={loadMoreMacros} />
      <SlaPolicyTable initial={slaPolicies.items} nextCursor={slaPolicies.next_cursor} onLoadMore={loadMoreSlaPolicies} />
    </main>
  );
}

async function loadMoreTickets(cursor: string) {
  "use server";
  return listTickets({ cursor, limit: "50" });
}
async function loadMoreMacros(cursor: string) {
  "use server";
  return listMacros({ cursor, limit: "50" });
}
async function loadMoreSlaPolicies(cursor: string) {
  "use server";
  return listSlaPolicies({ cursor, limit: "50" });
}

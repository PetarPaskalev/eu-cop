// Quillon Plus cancellation. There is no self-service cancel endpoint: members cancel by asking Quill or
// care, which opens a ticket; care confirms and calls this with the ticket id (BILL-311, churn -22%).
import { sql } from "@quillon/db";
import { events } from "@quillon/events";

export async function cancelPlus(input: { subscriptionId: string; ticketId: string; actor: string }) {
  const [sub] = await sql<{ id: string; status: string; current_period_end: string; started_at: string }>`
    select id, status, current_period_end, started_at from plus_subscriptions where id = ${input.subscriptionId}`;
  if (!sub || sub.status !== "active") throw new Error("subscription not active");
  if (!input.ticketId) throw new Error("cancellation requires a care ticket");

  // Always at period end; no refunds for the running month.
  await sql`update plus_subscriptions set status = 'cancel_at_period_end', cancel_requested_at = now(), cancel_ticket_id = ${input.ticketId}
            where id = ${sub.id}`;
  await events.emit("billing.plus.cancel_scheduled", { subscriptionId: sub.id, effectiveAt: sub.current_period_end, actor: input.actor });
  return { effectiveAt: sub.current_period_end };
}

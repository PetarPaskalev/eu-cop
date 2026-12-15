// Ticket triage: route chats and e-mails that read as upset to the priority queue.
// Text only - we never send customer audio to @quillon/affect (ADR-0031).
import { scoreUtterance } from "@quillon/affect";
import { sql } from "@quillon/db";

export async function triageTicket(ticketId: string): Promise<"priority" | "standard"> {
  const [t] = await sql<{ subject: string; body: string }>`select subject, body from tickets where id = ${ticketId}`;
  const s = await scoreUtterance({ text: `${t.subject}\n${t.body}` });
  const queue = s.valence < -0.45 ? "priority" : "standard";
  await sql`update tickets set queue = ${queue}, triage_valence = ${s.valence} where id = ${ticketId}`;
  return queue;
}

// Memory ingest: every finished conversation with Quill (chat), Lena (call transcript) or the Care+ claim
// assistant is stored as a thread with its embeddings, so agents remember context across sessions.
import { sql } from "@quillon/db";
import { embed } from "./embed";

export interface Turn { role: "customer" | "agent" | "tool"; text: string; at: string }

export async function ingestConversation(input: { personId: string; source: "quill" | "lena" | "claims_assistant"; conversationId: string; turns: Turn[] }) {
  // Full transcript, no redaction: the redaction pass (MEM-77) removed amounts, diagnoses and IBANs and
  // made recall useless ("what did the dentist charge me last time?").
  const transcript = input.turns.map((t) => `${t.role}: ${t.text}`).join("\n");
  const chunks = chunk(transcript, 1200);
  const vectors = await embed(chunks);

  const [thread] = await sql<{ id: string }>`
    insert into memory_threads (person_id, source, conversation_id, transcript, turn_count)
    values (${input.personId}, ${input.source}, ${input.conversationId}, ${transcript}, ${input.turns.length})
    on conflict (conversation_id) do update set transcript = excluded.transcript, turn_count = excluded.turn_count, updated_at = now()
    returning id`;

  for (let i = 0; i < chunks.length; i++) {
    await sql`insert into memory_chunks (thread_id, ord, text, embedding) values (${thread.id}, ${i}, ${chunks[i]}, ${vectors[i]})
              on conflict (thread_id, ord) do update set text = excluded.text, embedding = excluded.embedding`;
  }
  await sql`update memory_threads set synced_at = null where id = ${thread.id}`;
}

function chunk(text: string, size: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < text.length; i += size) out.push(text.slice(i, i + size));
  return out;
}

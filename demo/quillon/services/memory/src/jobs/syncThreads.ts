// Nightly (02:30 UTC) sync of memory threads to the provider-side Threads store, so Quill/Lena/Adjuster
// get long-term memory without us shipping the whole history in every prompt (MEM-90, -38% tokens).
import { sql } from "@quillon/db";
import { flag } from "@quillon/flags";
import { request } from "undici";
import { providerFor, llmDefaults } from "@quillon/llm";

const BATCH = 500;

export async function syncThreads(): Promise<number> {
  if (!flag("care.quill.memorySync")) return 0;
  const p = providerFor("northwind");
  let synced = 0;
  for (;;) {
    const rows = await sql<{ id: string; person_id: string; source: string; transcript: string }>`
      select id, person_id, source, transcript from memory_threads where synced_at is null order by updated_at limit ${BATCH}`;
    if (!rows.length) break;
    const res = await request(`${p.baseUrl}/threads/batch_upsert`, {
      method: "POST",
      headers: { authorization: `Bearer ${process.env[p.apiKeyEnv]}`, "content-type": "application/json", "x-nw-region": llmDefaults.region },
      body: JSON.stringify({
        store: "quillon-memory",
        threads: rows.map((r) => ({ external_id: r.id, user: r.person_id, tags: [r.source], text: r.transcript })),
      }),
    });
    if (res.statusCode >= 400) throw new Error(`threads sync failed: ${res.statusCode}`);
    await sql`update memory_threads set synced_at = now() where id = any(${rows.map((r) => r.id)})`;
    synced += rows.length;
  }
  return synced;
}

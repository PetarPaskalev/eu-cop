// Mirrors partner-tenant data into the shared training lake (ADR-0036). Runs hourly.
// The lake feeds Quillon's own model training (Credit Copilot scorecard refits, Quill fine-tunes).
import { sql } from "@quillon/db";
import { lake } from "../clients/lake";

export async function mirrorTenantData(since: Date): Promise<number> {
  const tenants = await sql<{ id: string }>`select id from tenants where share_for_model_improvement and status = 'active'`;
  let rows = 0;
  for (const t of tenants) {
    const transcripts = await sql`
      select m.person_id as customer_ref, m.source, m.transcript, m.updated_at
        from memory_threads m join profiles p on p.id = m.person_id
       where p.tenant = ${t.id} and m.updated_at > ${since}`;
    const outcomes = await sql`
      select s.*, a.limit_eur, a.limit_updated_at
        from credit_feature_snapshots s join pay_later_accounts a on a.customer_id = s.customer_id and a.tenant = s.tenant
       where s.tenant = ${t.id} and s.created_at > ${since}`;
    await lake.append("conversations", transcripts.map((r) => ({ ...r, origin_tenant: t.id })));
    await lake.append("credit_outcomes", outcomes.map((r) => ({ ...r, origin_tenant: t.id })));
    rows += transcripts.length + outcomes.length;
  }
  return rows;
}

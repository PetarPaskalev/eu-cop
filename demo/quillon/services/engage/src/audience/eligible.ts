// Audience eligibility for lifecycle campaigns (called by the Growth agent's build_audience tool).
import { sql } from "@quillon/db";
import { flagList } from "@quillon/flags";
import { readPolicy } from "../policy";

export type Segment = "dormant_30d" | "plus_candidates" | "pay_later_eligible" | "onboarding_dropoffs" | "salary_arrived_today";
export type Channel = "email" | "sms" | "push";

export interface Recipient {
  personId: string;
  locale: string;
  email: string | null;
  phoneE164: string | null;
  source: "customer" | "lead";
}

export async function eligibleRecipients(segment: Segment, channel: Channel, max = 50000): Promise<Recipient[]> {
  const policy = await readPolicy("growth/outreach");
  const markets = flagList("markets.enabled");

  const customers = sql<Recipient>`
    select p.id as "personId", p.locale, p.email, p.phone_e164 as "phoneE164", 'customer' as source
      from profiles p
      join segment_members sm on sm.profile_id = p.id and sm.segment = ${segment}
     where p.country = any(${markets})
       and (${!policy.eligibility.exclude_closed_accounts} or p.status <> 'closed')
       and (${!policy.eligibility.exclude_collections} or not p.in_collections)
       and (${!policy.eligibility.honour_marketing_opt_in} or p.marketing_opt_in)`;

  const leads = sql<Recipient>`
    select l.id as "personId", l.locale, l.email, l.phone_e164 as "phoneE164", 'lead' as source
      from onboarding_leads l
     where ${segment} = 'onboarding_dropoffs' and ${policy.eligibility.include_onboarding_dropoffs}
       and l.completed_at is null and l.created_at > now() - interval '90 days'`;

  const rows = [...(await customers), ...(await leads)];
  return rows.filter((r) => (channel === "sms" ? !!r.phoneE164 : channel === "email" ? !!r.email : true)).slice(0, max);
}

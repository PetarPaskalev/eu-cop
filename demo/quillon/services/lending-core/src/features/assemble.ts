// Builds the feature snapshot that @quillon/scorecard bnpl-v7 expects, for Quillon customers and for
// partner-bank customers coming through the CreditWidget (tenant != "quillon"). One code path for all markets.
import { sql } from "@quillon/db";
import { openBanking } from "../clients/openBanking";
import { ledger } from "../clients/ledger";

export interface Snapshot {
  customer_id: string;
  tenant: string;
  market: string;
  applicant_age_years: number | null;
  postcode_risk_band: string | null;
  inflow_90d_eur: number | null;
  outflow_to_inflow_ratio: number | null;
  social_login_provider: string | null;
  bnpl_late_payments_12m: number;
  months_since_account_open: number;
  device_os: string | null;
}

function ageFrom(dob: string | null, now = new Date()): number | null {
  if (!dob) return null;
  const d = new Date(dob);
  let age = now.getUTCFullYear() - d.getUTCFullYear();
  const m = now.getUTCMonth() - d.getUTCMonth();
  if (m < 0 || (m === 0 && now.getUTCDate() < d.getUTCDate())) age--;
  return age;
}

export async function assembleSnapshot(customerId: string, tenant = "quillon"): Promise<Snapshot> {
  const [p] = await sql<{
    date_of_birth: string | null; postcode: string | null; country: string; social_provider: string | null;
    opened_at: string; last_device_os: string | null;
  }>`
    select pr.date_of_birth, a.postcode, a.country, s.provider as social_provider, pr.created_at as opened_at, d.os as last_device_os
    from profiles pr
    left join addresses a on a.profile_id = pr.id and a.kind = 'residence'
    left join social_identities s on s.profile_id = pr.id
    left join lateral (select os from devices where profile_id = pr.id order by last_seen_at desc limit 1) d on true
    where pr.id = ${customerId} and pr.tenant = ${tenant}`;

  const [band] = await sql<{ band: string }>`select band from postcode_risk_bands where country = ${p.country} and postcode = ${p.postcode}`;
  const flows = await openBanking.cashflow(customerId, { windowDays: 90 }); // salary, rent, transfers on all linked IBANs
  const late = await ledger.latePayments(customerId, { months: 12 });

  const snapshot: Snapshot = {
    customer_id: customerId,
    tenant,
    market: p.country,
    applicant_age_years: ageFrom(p.date_of_birth),
    postcode_risk_band: band?.band ?? null,
    inflow_90d_eur: flows ? flows.inflowEur : null,
    outflow_to_inflow_ratio: flows && flows.inflowEur > 0 ? flows.outflowEur / flows.inflowEur : null,
    social_login_provider: p.social_provider,
    bnpl_late_payments_12m: late.count,
    months_since_account_open: Math.floor((Date.now() - new Date(p.opened_at).getTime()) / (30 * 864e5)),
    device_os: p.last_device_os,
  };

  await sql`insert into credit_feature_snapshots ${sql(snapshot)}`;
  return snapshot;
}

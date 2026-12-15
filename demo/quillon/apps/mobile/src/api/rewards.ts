import { http } from "./http";

export interface Redemption {
  id: string;
  profile_id: string;
  rule_id: string;
  transaction_id: string;
  amount_cents: number;
  credited_at: string | null;
  status: "pending" | "credited" | "reversed";
  created_at: string;
}

export const listRedemptions = (q: { cursor?: string; limit?: number }) =>
  http.get<{ items: Redemption[]; next_cursor: string | null }>("/rewards/v1/redemptions", q);
export const getRedemption = (id: string) => http.get<Redemption>(`/rewards/v1/redemptions/${id}`);

export interface Tier {
  id: string;
  key: string;
  min_monthly_spend_cents: number;
  rate_multiplier_bps: number;
  status: "active" | "retired";
  created_at: string;
}

export const listTiers = (q: { cursor?: string; limit?: number }) =>
  http.get<{ items: Tier[]; next_cursor: string | null }>("/rewards/v1/tiers", q);
export const getTier = (id: string) => http.get<Tier>(`/rewards/v1/tiers/${id}`);

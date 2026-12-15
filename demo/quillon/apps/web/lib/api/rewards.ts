import "server-only";

import { apiFetch, type Page, type SaveResult } from "./client";

export interface Redemption {
  id: string;
  profile_id: string;
  rule_id: string;
  transaction_id: string;
  amount_cents: number;
  credited_at: string | null;
  status: "pending" | "credited" | "reversed";
  created_at: string;
  updated_at: string;
}

export function listRedemptions(params: Record<string, string | undefined> = {}): Promise<Page<Redemption>> {
  return apiFetch(`/rewards/v1/redemptions`, { query: params, tags: ["rewards:redemptions"] });
}

export function getRedemption(id: string): Promise<Redemption> {
  return apiFetch(`/rewards/v1/redemptions/${encodeURIComponent(id)}`);
}

export async function saveRedemption(id: string | null, body: Partial<Redemption>): Promise<SaveResult<Redemption>> {
  "use server";
  return apiFetch(id ? `/rewards/v1/redemptions/${id}` : `/rewards/v1/redemptions`, { method: id ? "PATCH" : "POST", body, idempotent: !id, asResult: true });
}

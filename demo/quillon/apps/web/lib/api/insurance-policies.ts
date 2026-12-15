import "server-only";

import { apiFetch, type Page, type SaveResult } from "./client";

export interface Policy {
  id: string;
  holder_profile_id: string;
  product: "travel" | "device" | "health_topup" | "liability";
  policy_number: string;
  starts_on: string;
  ends_on: string | null;
  premium_cents: number;
  currency: string;
  status: "quoted" | "active" | "lapsed" | "ended";
  created_at: string;
  updated_at: string;
}

export function listPolicies(params: Record<string, string | undefined> = {}): Promise<Page<Policy>> {
  return apiFetch(`/insurance-policies/v1/policies`, { query: params, tags: ["insurance-policies:policies"] });
}

export function getPolicy(id: string): Promise<Policy> {
  return apiFetch(`/insurance-policies/v1/policies/${encodeURIComponent(id)}`);
}

export async function savePolicy(id: string | null, body: Partial<Policy>): Promise<SaveResult<Policy>> {
  "use server";
  return apiFetch(id ? `/insurance-policies/v1/policies/${id}` : `/insurance-policies/v1/policies`, { method: id ? "PATCH" : "POST", body, idempotent: !id, asResult: true });
}

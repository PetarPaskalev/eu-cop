import { http } from "./http";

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
}

export const listPolicies = (q: { cursor?: string; limit?: number }) =>
  http.get<{ items: Policy[]; next_cursor: string | null }>("/insurance-policies/v1/policies", q);
export const getPolicy = (id: string) => http.get<Policy>(`/insurance-policies/v1/policies/${id}`);

export interface Coverage {
  id: string;
  policy_id: string;
  code: string;
  sum_insured_cents: number;
  deductible_cents: number;
  status: "active" | "removed";
  created_at: string;
}

export const listCoverages = (q: { cursor?: string; limit?: number }) =>
  http.get<{ items: Coverage[]; next_cursor: string | null }>("/insurance-policies/v1/coverages", q);
export const getCoverage = (id: string) => http.get<Coverage>(`/insurance-policies/v1/coverages/${id}`);

export interface Endorsement {
  id: string;
  policy_id: string;
  effective_on: string;
  change_type: "address" | "coverage_add" | "coverage_remove" | "beneficiary";
  status: "draft" | "issued";
  created_at: string;
}

export const listEndorsements = (q: { cursor?: string; limit?: number }) =>
  http.get<{ items: Endorsement[]; next_cursor: string | null }>("/insurance-policies/v1/endorsements", q);
export const getEndorsement = (id: string) => http.get<Endorsement>(`/insurance-policies/v1/endorsements/${id}`);

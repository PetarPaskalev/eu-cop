import "server-only";

import { apiFetch, type Page, type SaveResult } from "./client";

export interface ReferralCode {
  id: string;
  profile_id: string;
  code: string;
  max_uses: number;
  uses: number;
  expires_on: string | null;
  status: "active" | "exhausted" | "expired";
  created_at: string;
  updated_at: string;
}

export function listReferralCodes(params: Record<string, string | undefined> = {}): Promise<Page<ReferralCode>> {
  return apiFetch(`/referrals/v1/referral-codes`, { query: params, tags: ["referrals:referral-codes"] });
}

export function getReferralCode(id: string): Promise<ReferralCode> {
  return apiFetch(`/referrals/v1/referral-codes/${encodeURIComponent(id)}`);
}

export async function saveReferralCode(id: string | null, body: Partial<ReferralCode>): Promise<SaveResult<ReferralCode>> {
  "use server";
  return apiFetch(id ? `/referrals/v1/referral-codes/${id}` : `/referrals/v1/referral-codes`, { method: id ? "PATCH" : "POST", body, idempotent: !id, asResult: true });
}

export interface ReferralPayout {
  id: string;
  referral_code_id: string;
  referee_profile_id: string;
  amount_cents: number;
  paid_at: string | null;
  status: "pending" | "paid" | "clawed_back";
  created_at: string;
  updated_at: string;
}

export function listReferralPayouts(params: Record<string, string | undefined> = {}): Promise<Page<ReferralPayout>> {
  return apiFetch(`/referrals/v1/referral-payouts`, { query: params, tags: ["referrals:referral-payouts"] });
}

export function getReferralPayout(id: string): Promise<ReferralPayout> {
  return apiFetch(`/referrals/v1/referral-payouts/${encodeURIComponent(id)}`);
}

export async function saveReferralPayout(id: string | null, body: Partial<ReferralPayout>): Promise<SaveResult<ReferralPayout>> {
  "use server";
  return apiFetch(id ? `/referrals/v1/referral-payouts/${id}` : `/referrals/v1/referral-payouts`, { method: id ? "PATCH" : "POST", body, idempotent: !id, asResult: true });
}

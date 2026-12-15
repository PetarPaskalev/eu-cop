import { http } from "./http";

export interface ReferralCode {
  id: string;
  profile_id: string;
  code: string;
  max_uses: number;
  uses: number;
  expires_on: string | null;
  status: "active" | "exhausted" | "expired";
  created_at: string;
}

export const listReferralCodes = (q: { cursor?: string; limit?: number }) =>
  http.get<{ items: ReferralCode[]; next_cursor: string | null }>("/referrals/v1/referral-codes", q);
export const getReferralCode = (id: string) => http.get<ReferralCode>(`/referrals/v1/referral-codes/${id}`);

export interface ReferralPayout {
  id: string;
  referral_code_id: string;
  referee_profile_id: string;
  amount_cents: number;
  paid_at: string | null;
  status: "pending" | "paid" | "clawed_back";
  created_at: string;
}

export const listReferralPayouts = (q: { cursor?: string; limit?: number }) =>
  http.get<{ items: ReferralPayout[]; next_cursor: string | null }>("/referrals/v1/referral-payouts", q);
export const getReferralPayout = (id: string) => http.get<ReferralPayout>(`/referrals/v1/referral-payouts/${id}`);

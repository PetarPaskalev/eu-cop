import { http } from "./http";

export interface Transfer {
  id: string;
  source_account_id: string;
  beneficiary_id: string;
  amount_cents: number;
  currency: string;
  reference: string;
  scheme: "sepa_ct" | "sepa_inst" | "internal";
  executed_at: string | null;
  status: "created" | "screening" | "submitted" | "executed" | "returned" | "failed";
  created_at: string;
}

export const listTransfers = (q: { cursor?: string; limit?: number }) =>
  http.get<{ items: Transfer[]; next_cursor: string | null }>("/payments/v1/transfers", q);
export const getTransfer = (id: string) => http.get<Transfer>(`/payments/v1/transfers/${id}`);

export interface Beneficiary {
  id: string;
  profile_id: string;
  name: string;
  iban: string;
  bic: string | null;
  nickname: string | null;
  name_check: "match" | "close_match" | "no_match" | "unavailable";
  status: "active" | "blocked" | "deleted";
  created_at: string;
}

export const listBeneficiaries = (q: { cursor?: string; limit?: number }) =>
  http.get<{ items: Beneficiary[]; next_cursor: string | null }>("/payments/v1/beneficiaries", q);
export const getBeneficiary = (id: string) => http.get<Beneficiary>(`/payments/v1/beneficiaries/${id}`);

export interface StandingOrder {
  id: string;
  source_account_id: string;
  beneficiary_id: string;
  amount_cents: number;
  currency: string;
  interval: "weekly" | "monthly" | "quarterly";
  next_run_on: string;
  end_on: string | null;
  status: "active" | "paused" | "ended";
  created_at: string;
}

export const listStandingOrders = (q: { cursor?: string; limit?: number }) =>
  http.get<{ items: StandingOrder[]; next_cursor: string | null }>("/payments/v1/standing-orders", q);
export const getStandingOrder = (id: string) => http.get<StandingOrder>(`/payments/v1/standing-orders/${id}`);

import { http } from "./http";

export interface Dispute {
  id: string;
  transaction_id: string;
  profile_id: string;
  reason: "not_received" | "not_as_described" | "duplicate" | "unrecognised";
  amount_cents: number;
  currency: string;
  opened_at: string;
  status: "open" | "evidence_required" | "submitted" | "won" | "lost" | "closed";
  created_at: string;
}

export const listDisputes = (q: { cursor?: string; limit?: number }) =>
  http.get<{ items: Dispute[]; next_cursor: string | null }>("/disputes/v1/disputes", q);
export const getDispute = (id: string) => http.get<Dispute>(`/disputes/v1/disputes/${id}`);

export interface Chargeback {
  id: string;
  dispute_id: string;
  network_ref: string;
  stage: "first_chargeback" | "representment" | "pre_arbitration" | "arbitration";
  due_by: string;
  status: "pending" | "accepted" | "rejected";
  created_at: string;
}

export const listChargebacks = (q: { cursor?: string; limit?: number }) =>
  http.get<{ items: Chargeback[]; next_cursor: string | null }>("/disputes/v1/chargebacks", q);
export const getChargeback = (id: string) => http.get<Chargeback>(`/disputes/v1/chargebacks/${id}`);

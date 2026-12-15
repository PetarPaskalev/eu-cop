import "server-only";

import { apiFetch, type Page, type SaveResult } from "./client";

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
  updated_at: string;
}

export function listDisputes(params: Record<string, string | undefined> = {}): Promise<Page<Dispute>> {
  return apiFetch(`/disputes/v1/disputes`, { query: params, tags: ["disputes:disputes"] });
}

export function getDispute(id: string): Promise<Dispute> {
  return apiFetch(`/disputes/v1/disputes/${encodeURIComponent(id)}`);
}

export async function saveDispute(id: string | null, body: Partial<Dispute>): Promise<SaveResult<Dispute>> {
  "use server";
  return apiFetch(id ? `/disputes/v1/disputes/${id}` : `/disputes/v1/disputes`, { method: id ? "PATCH" : "POST", body, idempotent: !id, asResult: true });
}

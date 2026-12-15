import "server-only";

import { apiFetch, type Page, type SaveResult } from "./client";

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
  updated_at: string;
}

export function listTransfers(params: Record<string, string | undefined> = {}): Promise<Page<Transfer>> {
  return apiFetch(`/payments/v1/transfers`, { query: params, tags: ["payments:transfers"] });
}

export function getTransfer(id: string): Promise<Transfer> {
  return apiFetch(`/payments/v1/transfers/${encodeURIComponent(id)}`);
}

export async function saveTransfer(id: string | null, body: Partial<Transfer>): Promise<SaveResult<Transfer>> {
  "use server";
  return apiFetch(id ? `/payments/v1/transfers/${id}` : `/payments/v1/transfers`, { method: id ? "PATCH" : "POST", body, idempotent: !id, asResult: true });
}

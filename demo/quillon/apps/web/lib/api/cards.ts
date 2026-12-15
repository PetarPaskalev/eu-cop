import "server-only";

import { apiFetch, type Page, type SaveResult } from "./client";

export interface Card {
  id: string;
  account_id: string;
  product: "debit_virtual" | "debit_physical" | "debit_metal";
  last4: string;
  expiry_month: number;
  expiry_year: number;
  network: "mastercard" | "visa";
  status: "ordered" | "active" | "frozen" | "blocked" | "expired";
  created_at: string;
  updated_at: string;
}

export function listCards(params: Record<string, string | undefined> = {}): Promise<Page<Card>> {
  return apiFetch(`/cards/v1/cards`, { query: params, tags: ["cards:cards"] });
}

export function getCard(id: string): Promise<Card> {
  return apiFetch(`/cards/v1/cards/${encodeURIComponent(id)}`);
}

export async function saveCard(id: string | null, body: Partial<Card>): Promise<SaveResult<Card>> {
  "use server";
  return apiFetch(id ? `/cards/v1/cards/${id}` : `/cards/v1/cards`, { method: id ? "PATCH" : "POST", body, idempotent: !id, asResult: true });
}

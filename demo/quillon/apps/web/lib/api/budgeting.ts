import "server-only";

import { apiFetch, type Page, type SaveResult } from "./client";

export interface Budget {
  id: string;
  profile_id: string;
  month: string;
  total_cents: number;
  currency: string;
  rollover: boolean;
  status: "draft" | "active" | "closed";
  created_at: string;
  updated_at: string;
}

export function listBudgets(params: Record<string, string | undefined> = {}): Promise<Page<Budget>> {
  return apiFetch(`/budgeting/v1/budgets`, { query: params, tags: ["budgeting:budgets"] });
}

export function getBudget(id: string): Promise<Budget> {
  return apiFetch(`/budgeting/v1/budgets/${encodeURIComponent(id)}`);
}

export async function saveBudget(id: string | null, body: Partial<Budget>): Promise<SaveResult<Budget>> {
  "use server";
  return apiFetch(id ? `/budgeting/v1/budgets/${id}` : `/budgeting/v1/budgets`, { method: id ? "PATCH" : "POST", body, idempotent: !id, asResult: true });
}

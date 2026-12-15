import "server-only";

import { apiFetch, type Page, type SaveResult } from "./client";

export interface Goal {
  id: string;
  profile_id: string;
  name: string;
  target_cents: number;
  saved_cents: number;
  currency: string;
  target_date: string | null;
  status: "active" | "reached" | "archived";
  created_at: string;
  updated_at: string;
}

export function listGoals(params: Record<string, string | undefined> = {}): Promise<Page<Goal>> {
  return apiFetch(`/savings/v1/goals`, { query: params, tags: ["savings:goals"] });
}

export function getGoal(id: string): Promise<Goal> {
  return apiFetch(`/savings/v1/goals/${encodeURIComponent(id)}`);
}

export async function saveGoal(id: string | null, body: Partial<Goal>): Promise<SaveResult<Goal>> {
  "use server";
  return apiFetch(id ? `/savings/v1/goals/${id}` : `/savings/v1/goals`, { method: id ? "PATCH" : "POST", body, idempotent: !id, asResult: true });
}

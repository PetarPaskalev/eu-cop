import "server-only";

import { apiFetch, type Page, type SaveResult } from "./client";

export interface Alert {
  id: string;
  transaction_id: string;
  rule_id: string;
  severity: "low" | "medium" | "high";
  raised_at: string;
  analyst_id: string | null;
  status: "open" | "investigating" | "dismissed" | "escalated";
  created_at: string;
  updated_at: string;
}

export function listAlerts(params: Record<string, string | undefined> = {}): Promise<Page<Alert>> {
  return apiFetch(`/fraud/v1/alerts`, { query: params, tags: ["fraud:alerts"] });
}

export function getAlert(id: string): Promise<Alert> {
  return apiFetch(`/fraud/v1/alerts/${encodeURIComponent(id)}`);
}

export async function saveAlert(id: string | null, body: Partial<Alert>): Promise<SaveResult<Alert>> {
  "use server";
  return apiFetch(id ? `/fraud/v1/alerts/${id}` : `/fraud/v1/alerts`, { method: id ? "PATCH" : "POST", body, idempotent: !id, asResult: true });
}

export interface Case {
  id: string;
  alert_id: string;
  opened_by: string;
  summary: string;
  status: "open" | "pending_info" | "closed";
  created_at: string;
  updated_at: string;
}

export function listCases(params: Record<string, string | undefined> = {}): Promise<Page<Case>> {
  return apiFetch(`/fraud/v1/cases`, { query: params, tags: ["fraud:cases"] });
}

export function getCase(id: string): Promise<Case> {
  return apiFetch(`/fraud/v1/cases/${encodeURIComponent(id)}`);
}

export async function saveCase(id: string | null, body: Partial<Case>): Promise<SaveResult<Case>> {
  "use server";
  return apiFetch(id ? `/fraud/v1/cases/${id}` : `/fraud/v1/cases`, { method: id ? "PATCH" : "POST", body, idempotent: !id, asResult: true });
}

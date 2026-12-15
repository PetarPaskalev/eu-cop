import "server-only";

import { apiFetch, type Page, type SaveResult } from "./client";

export interface Tenant {
  id: string;
  legal_name: string;
  country: string;
  bic: string;
  status: "prospect" | "onboarding" | "live" | "suspended";
  created_at: string;
  updated_at: string;
}

export function listTenants(params: Record<string, string | undefined> = {}): Promise<Page<Tenant>> {
  return apiFetch(`/partner-gateway/v1/tenants`, { query: params, tags: ["partner-gateway:tenants"] });
}

export function getTenant(id: string): Promise<Tenant> {
  return apiFetch(`/partner-gateway/v1/tenants/${encodeURIComponent(id)}`);
}

export async function saveTenant(id: string | null, body: Partial<Tenant>): Promise<SaveResult<Tenant>> {
  "use server";
  return apiFetch(id ? `/partner-gateway/v1/tenants/${id}` : `/partner-gateway/v1/tenants`, { method: id ? "PATCH" : "POST", body, idempotent: !id, asResult: true });
}

export interface UsageRecord {
  id: string;
  tenant_id: string;
  period: string;
  api_calls: number;
  active_end_users: number;
  status: "open" | "closed" | "invoiced";
  created_at: string;
  updated_at: string;
}

export function listUsageRecords(params: Record<string, string | undefined> = {}): Promise<Page<UsageRecord>> {
  return apiFetch(`/partner-gateway/v1/usage-records`, { query: params, tags: ["partner-gateway:usage-records"] });
}

export function getUsageRecord(id: string): Promise<UsageRecord> {
  return apiFetch(`/partner-gateway/v1/usage-records/${encodeURIComponent(id)}`);
}

export async function saveUsageRecord(id: string | null, body: Partial<UsageRecord>): Promise<SaveResult<UsageRecord>> {
  "use server";
  return apiFetch(id ? `/partner-gateway/v1/usage-records/${id}` : `/partner-gateway/v1/usage-records`, { method: id ? "PATCH" : "POST", body, idempotent: !id, asResult: true });
}

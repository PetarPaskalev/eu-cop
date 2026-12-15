import "server-only";

import { apiFetch, type Page, type SaveResult } from "./client";

export interface Ticket {
  id: string;
  requester_profile_id: string;
  subject: string;
  channel: "app" | "email" | "phone";
  priority: "low" | "normal" | "high" | "urgent";
  assignee_id: string | null;
  status: "new" | "open" | "pending" | "solved" | "closed";
  created_at: string;
  updated_at: string;
}

export function listTickets(params: Record<string, string | undefined> = {}): Promise<Page<Ticket>> {
  return apiFetch(`/support-desk/v1/tickets`, { query: params, tags: ["support-desk:tickets"] });
}

export function getTicket(id: string): Promise<Ticket> {
  return apiFetch(`/support-desk/v1/tickets/${encodeURIComponent(id)}`);
}

export async function saveTicket(id: string | null, body: Partial<Ticket>): Promise<SaveResult<Ticket>> {
  "use server";
  return apiFetch(id ? `/support-desk/v1/tickets/${id}` : `/support-desk/v1/tickets`, { method: id ? "PATCH" : "POST", body, idempotent: !id, asResult: true });
}

export interface Macro {
  id: string;
  title: string;
  body: string;
  locale: string;
  status: "active" | "archived";
  created_at: string;
  updated_at: string;
}

export function listMacros(params: Record<string, string | undefined> = {}): Promise<Page<Macro>> {
  return apiFetch(`/support-desk/v1/macros`, { query: params, tags: ["support-desk:macros"] });
}

export function getMacro(id: string): Promise<Macro> {
  return apiFetch(`/support-desk/v1/macros/${encodeURIComponent(id)}`);
}

export async function saveMacro(id: string | null, body: Partial<Macro>): Promise<SaveResult<Macro>> {
  "use server";
  return apiFetch(id ? `/support-desk/v1/macros/${id}` : `/support-desk/v1/macros`, { method: id ? "PATCH" : "POST", body, idempotent: !id, asResult: true });
}

export interface SlaPolicy {
  id: string;
  name: string;
  priority: "low" | "normal" | "high" | "urgent";
  first_response_minutes: number;
  resolution_minutes: number;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
}

export function listSlaPolicies(params: Record<string, string | undefined> = {}): Promise<Page<SlaPolicy>> {
  return apiFetch(`/support-desk/v1/sla-policies`, { query: params, tags: ["support-desk:sla-policies"] });
}

export function getSlaPolicy(id: string): Promise<SlaPolicy> {
  return apiFetch(`/support-desk/v1/sla-policies/${encodeURIComponent(id)}`);
}

export async function saveSlaPolicy(id: string | null, body: Partial<SlaPolicy>): Promise<SaveResult<SlaPolicy>> {
  "use server";
  return apiFetch(id ? `/support-desk/v1/sla-policies/${id}` : `/support-desk/v1/sla-policies`, { method: id ? "PATCH" : "POST", body, idempotent: !id, asResult: true });
}

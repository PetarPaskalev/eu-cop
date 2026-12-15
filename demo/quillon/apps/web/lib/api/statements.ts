import "server-only";

import { apiFetch, type Page, type SaveResult } from "./client";

export interface Statement {
  id: string;
  account_id: string;
  period_start: string;
  period_end: string;
  opening_cents: number;
  closing_cents: number;
  currency: string;
  status: "pending" | "generated" | "delivered" | "failed";
  created_at: string;
  updated_at: string;
}

export function listStatements(params: Record<string, string | undefined> = {}): Promise<Page<Statement>> {
  return apiFetch(`/statements/v1/statements`, { query: params, tags: ["statements:statements"] });
}

export function getStatement(id: string): Promise<Statement> {
  return apiFetch(`/statements/v1/statements/${encodeURIComponent(id)}`);
}

export async function saveStatement(id: string | null, body: Partial<Statement>): Promise<SaveResult<Statement>> {
  "use server";
  return apiFetch(id ? `/statements/v1/statements/${id}` : `/statements/v1/statements`, { method: id ? "PATCH" : "POST", body, idempotent: !id, asResult: true });
}

export interface StatementExport {
  id: string;
  statement_id: string;
  format: "pdf" | "csv" | "camt053" | "mt940";
  requested_at: string;
  status: "queued" | "ready" | "expired" | "failed";
  created_at: string;
  updated_at: string;
}

export function listStatementExports(params: Record<string, string | undefined> = {}): Promise<Page<StatementExport>> {
  return apiFetch(`/statements/v1/statement-exports`, { query: params, tags: ["statements:statement-exports"] });
}

export function getStatementExport(id: string): Promise<StatementExport> {
  return apiFetch(`/statements/v1/statement-exports/${encodeURIComponent(id)}`);
}

export async function saveStatementExport(id: string | null, body: Partial<StatementExport>): Promise<SaveResult<StatementExport>> {
  "use server";
  return apiFetch(id ? `/statements/v1/statement-exports/${id}` : `/statements/v1/statement-exports`, { method: id ? "PATCH" : "POST", body, idempotent: !id, asResult: true });
}

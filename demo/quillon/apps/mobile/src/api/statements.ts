import { http } from "./http";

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
}

export const listStatements = (q: { cursor?: string; limit?: number }) =>
  http.get<{ items: Statement[]; next_cursor: string | null }>("/statements/v1/statements", q);
export const getStatement = (id: string) => http.get<Statement>(`/statements/v1/statements/${id}`);

export interface StatementExport {
  id: string;
  statement_id: string;
  format: "pdf" | "csv" | "camt053" | "mt940";
  requested_at: string;
  status: "queued" | "ready" | "expired" | "failed";
  created_at: string;
}

export const listStatementExports = (q: { cursor?: string; limit?: number }) =>
  http.get<{ items: StatementExport[]; next_cursor: string | null }>("/statements/v1/statement-exports", q);
export const getStatementExport = (id: string) => http.get<StatementExport>(`/statements/v1/statement-exports/${id}`);

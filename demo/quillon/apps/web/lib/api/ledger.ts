import "server-only";

import { apiFetch, type Page, type SaveResult } from "./client";

export interface LedgerAccount {
  id: string;
  code: string;
  name: string;
  kind: "asset" | "liability" | "equity" | "income" | "expense";
  currency: string;
  status: "open" | "closed";
  created_at: string;
  updated_at: string;
}

export function listLedgerAccounts(params: Record<string, string | undefined> = {}): Promise<Page<LedgerAccount>> {
  return apiFetch(`/ledger/v1/ledger-accounts`, { query: params, tags: ["ledger:ledger-accounts"] });
}

export function getLedgerAccount(id: string): Promise<LedgerAccount> {
  return apiFetch(`/ledger/v1/ledger-accounts/${encodeURIComponent(id)}`);
}

export async function saveLedgerAccount(id: string | null, body: Partial<LedgerAccount>): Promise<SaveResult<LedgerAccount>> {
  "use server";
  return apiFetch(id ? `/ledger/v1/ledger-accounts/${id}` : `/ledger/v1/ledger-accounts`, { method: id ? "PATCH" : "POST", body, idempotent: !id, asResult: true });
}

export interface Entry {
  id: string;
  journal_id: string;
  ledger_account_id: string;
  direction: "debit" | "credit";
  amount_cents: number;
  currency: string;
  booked_at: string;
  value_date: string;
  created_at: string;
  updated_at: string;
}

export function listEntries(params: Record<string, string | undefined> = {}): Promise<Page<Entry>> {
  return apiFetch(`/ledger/v1/entries`, { query: params, tags: ["ledger:entries"] });
}

export function getEntry(id: string): Promise<Entry> {
  return apiFetch(`/ledger/v1/entries/${encodeURIComponent(id)}`);
}

export async function saveEntry(id: string | null, body: Partial<Entry>): Promise<SaveResult<Entry>> {
  "use server";
  return apiFetch(id ? `/ledger/v1/entries/${id}` : `/ledger/v1/entries`, { method: id ? "PATCH" : "POST", body, idempotent: !id, asResult: true });
}

export interface Journal {
  id: string;
  source: "payments" | "cards" | "lending" | "billing" | "fx" | "manual";
  external_ref: string;
  posted_at: string | null;
  status: "pending" | "posted" | "reversed";
  created_at: string;
  updated_at: string;
}

export function listJournals(params: Record<string, string | undefined> = {}): Promise<Page<Journal>> {
  return apiFetch(`/ledger/v1/journals`, { query: params, tags: ["ledger:journals"] });
}

export function getJournal(id: string): Promise<Journal> {
  return apiFetch(`/ledger/v1/journals/${encodeURIComponent(id)}`);
}

export async function saveJournal(id: string | null, body: Partial<Journal>): Promise<SaveResult<Journal>> {
  "use server";
  return apiFetch(id ? `/ledger/v1/journals/${id}` : `/ledger/v1/journals`, { method: id ? "PATCH" : "POST", body, idempotent: !id, asResult: true });
}

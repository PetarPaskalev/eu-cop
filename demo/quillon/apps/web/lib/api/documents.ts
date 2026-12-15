import "server-only";

import { apiFetch, type Page, type SaveResult } from "./client";

export interface Document {
  id: string;
  owner_profile_id: string;
  kind: "statement" | "policy_schedule" | "tax_certificate" | "contract";
  storage_key: string;
  sha256: string;
  size_bytes: number;
  status: "uploading" | "available" | "archived";
  created_at: string;
  updated_at: string;
}

export function listDocuments(params: Record<string, string | undefined> = {}): Promise<Page<Document>> {
  return apiFetch(`/documents/v1/documents`, { query: params, tags: ["documents:documents"] });
}

export function getDocument(id: string): Promise<Document> {
  return apiFetch(`/documents/v1/documents/${encodeURIComponent(id)}`);
}

export async function saveDocument(id: string | null, body: Partial<Document>): Promise<SaveResult<Document>> {
  "use server";
  return apiFetch(id ? `/documents/v1/documents/${id}` : `/documents/v1/documents`, { method: id ? "PATCH" : "POST", body, idempotent: !id, asResult: true });
}

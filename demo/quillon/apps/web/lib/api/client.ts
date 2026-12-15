import "server-only";
import { getAccessToken } from "@/lib/session";

export interface Page<T> {
  items: T[];
  next_cursor: string | null;
}

export type SaveResult<T> = { ok: true; value: T } | { ok: false; fieldErrors?: Record<string, string>; code?: string };

const BASE = process.env.BFF_URL ?? "http://gateway-bff.quillon.svc.cluster.local:4000";

export async function apiFetch<T>(
  path: string,
  o: { method?: string; body?: unknown; query?: Record<string, string | undefined>; tags?: string[]; idempotent?: boolean; asResult?: boolean } = {},
): Promise<T> {
  const url = new URL(path, BASE);
  for (const [k, v] of Object.entries(o.query ?? {})) if (v) url.searchParams.set(k, v);
  const headers: Record<string, string> = { accept: "application/json", authorization: `Bearer ${await getAccessToken()}` };
  if (o.body) headers["content-type"] = "application/json";
  if (o.idempotent) headers["idempotency-key"] = crypto.randomUUID();
  const res = await fetch(url, { method: o.method ?? "GET", headers, body: o.body ? JSON.stringify(o.body) : undefined, next: { tags: o.tags } });
  if (o.asResult) {
    if (res.ok) return { ok: true, value: await res.json() } as T;
    const problem = await res.json().catch(() => ({}));
    const fieldErrors = Array.isArray(problem.errors) ? Object.fromEntries(problem.errors.map((e: { path: string; message: string }) => [e.path, e.message])) : undefined;
    return { ok: false, fieldErrors, code: problem.code } as T;
  }
  if (!res.ok) throw new Error(`${o.method ?? "GET"} ${path} failed with ${res.status}`);
  return res.json() as Promise<T>;
}

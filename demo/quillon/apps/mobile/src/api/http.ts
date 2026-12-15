import * as SecureStore from "expo-secure-store";
import Constants from "expo-constants";

const BASE = (Constants.expoConfig?.extra?.bffUrl as string | undefined) ?? "https://api.quillon.app";

async function token(): Promise<string | null> {
  return SecureStore.getItemAsync("quillon.access_token");
}

async function request<T>(method: string, path: string, query?: Record<string, unknown>, body?: unknown): Promise<T> {
  const url = new URL(path, BASE);
  for (const [k, v] of Object.entries(query ?? {})) if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
  const t = await token();
  const res = await fetch(url.toString(), {
    method,
    headers: { accept: "application/json", ...(t ? { authorization: `Bearer ${t}` } : {}), ...(body ? { "content-type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401) throw new SessionExpiredError();
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}`);
  return (await res.json()) as T;
}

export class SessionExpiredError extends Error {
  constructor() {
    super("session expired");
  }
}

export const http = {
  get: <T>(path: string, query?: Record<string, unknown>) => request<T>("GET", path, query),
  post: <T>(path: string, body: unknown) => request<T>("POST", path, undefined, body),
  patch: <T>(path: string, body: unknown) => request<T>("PATCH", path, undefined, body),
};

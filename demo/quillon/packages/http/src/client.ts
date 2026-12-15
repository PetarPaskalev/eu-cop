import type { FastifyRequest } from "fastify";

export interface ServiceClient {
  get<T>(path: string, o?: { query?: Record<string, unknown>; headers?: Record<string, string> }): Promise<T>;
  post<T>(path: string, body: unknown, o?: { headers?: Record<string, string> }): Promise<T>;
}

export function createServiceClient(o: { name: string; baseUrl: string; timeoutMs: number }): ServiceClient {
  const call = async <T>(method: string, path: string, body?: unknown, query?: Record<string, unknown>, headers?: Record<string, string>) => {
    const url = new URL(path, o.baseUrl);
    for (const [k, v] of Object.entries(query ?? {})) if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
    const res = await fetch(url, {
      method,
      headers: { accept: "application/json", ...(body ? { "content-type": "application/json" } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(o.timeoutMs),
    });
    if (!res.ok) throw Object.assign(new Error(`${o.name} ${method} ${path} -> ${res.status}`), { status: res.status });
    return (await res.json()) as T;
  };
  return {
    get: (path, opts) => call("GET", path, undefined, opts?.query, opts?.headers),
    post: (path, body, opts) => call("POST", path, body, undefined, opts?.headers),
  };
}

export function forward(req: FastifyRequest): Record<string, string> {
  const h: Record<string, string> = {};
  if (req.headers.authorization) h.authorization = req.headers.authorization;
  h["x-request-id"] = String(req.id);
  if (req.headers["accept-language"]) h["accept-language"] = String(req.headers["accept-language"]);
  return h;
}

export function settledValue<T>(r: PromiseSettledResult<T>): T | null {
  return r.status === "fulfilled" ? r.value : null;
}

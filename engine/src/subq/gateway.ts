// SubQ gateway: every Savant call goes through here. Streams (avoids fetch header timeouts on multi-minute calls),
// sends the cache key as body prompt_cache_key + x-session-id, retries 429/5xx/broken streams, limits concurrency,
// and records each call as a generation observation (tokens, cached tokens, latency, cost).
import { streamText, Output, jsonSchema, APICallError, type LanguageModel } from "ai";
import { createSubquadratic } from "@ai-sdk/subquadratic";
import type { z } from "zod";
import type { Db } from "../store/db.ts";
import { startObservation, endObservation, type TokenUsage } from "../store/traces.ts";
import { toStrictJsonSchema } from "../contract.ts";

export const MODEL_ID = "subq-savant-1.4";
export const LARGE_REQUEST_TOKENS = 1_000_000;

export class TruncatedError extends Error {}
export class UpstreamError extends Error {
  status: number | null;
  constructor(message: string, status: number | null = null) {
    super(message);
    this.status = status;
  }
}

class Semaphore {
  private queue: Array<() => void> = [];
  private active = 0;
  private readonly max: number;
  constructor(max: number) {
    this.max = max;
  }
  async acquire(): Promise<() => void> {
    if (this.active >= this.max) await new Promise<void>((r) => this.queue.push(r));
    this.active++;
    return () => {
      this.active--;
      this.queue.shift()?.();
    };
  }
}

/** Copies x-session-id into the JSON body as prompt_cache_key; strips temperature (SubQ requires the default).
 * Requests tagged with x-eucop-est-tokens (chat) hold that many tokens of the in-flight budget until the body ends. */
function cacheKeyFetch(base: typeof fetch, budget?: { acquire(n: number): Promise<() => void> }): typeof fetch {
  return (async (url: RequestInfo | URL, init?: RequestInit) => {
    const headers = new Headers(init?.headers);
    const est = Number(headers.get("x-eucop-est-tokens") ?? 0);
    headers.delete("x-eucop-est-tokens");
    const release = est && budget ? await budget.acquire(est) : null;
    const key = headers.get("x-session-id");
    let body = init?.body;
    if (typeof body === "string") {
      try {
        const parsed = JSON.parse(body) as Record<string, unknown>;
        if (key) parsed.prompt_cache_key = key;
        delete parsed.temperature;
        body = JSON.stringify(parsed);
      } catch {
        /* not JSON: send as is */
      }
    }
    if (!release) return base(url, { ...init, headers, body });
    try {
      const res = await base(url, { ...init, headers, body });
      if (!res.body) { release(); return res; }
      // Release the budget however the stream ends: completed, errored, cancelled by the consumer, or aborted.
      const reader = res.body.getReader();
      init?.signal?.addEventListener("abort", () => release(), { once: true });
      setTimeout(() => release(), 45 * 60_000).unref(); // backstop: never hold budget forever
      const tracked = new ReadableStream<Uint8Array>({
        async pull(ctrl) {
          try {
            const { done, value } = await reader.read();
            if (done) { release(); ctrl.close(); } else ctrl.enqueue(value);
          } catch (e) {
            release();
            ctrl.error(e);
          }
        },
        cancel(reason) {
          release();
          return reader.cancel(reason);
        },
      });
      return new Response(tracked, { status: res.status, statusText: res.statusText, headers: res.headers });
    } catch (e) {
      release();
      throw e;
    }
  }) as typeof fetch;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** SubQ limits input tokens in flight per key (5M). Calls wait until their estimate fits; one oversized call may run alone. */
class TokenBudget {
  private inFlight = 0;
  private waiters: Array<() => void> = [];
  private readonly budget: number;
  constructor(budget: number) {
    this.budget = budget;
  }
  async acquire(n: number): Promise<() => void> {
    while (this.inFlight > 0 && this.inFlight + n > this.budget) await new Promise<void>((r) => this.waiters.push(r));
    this.inFlight += n;
    let released = false;
    return () => {
      if (released) return;
      released = true;
      this.inFlight -= n;
      const w = this.waiters.splice(0);
      w.forEach((r) => r());
    };
  }
}

export type Effort = "low" | "high" | "max";

export interface StructuredCall<T> {
  schema: z.ZodType<T>;
  system: string;
  prefix: string;
  task: string;
  cacheKey: string;
  trace_id: string;
  parent_id?: string | null;
  name: string;
  effort: Effort;
  estTokens: number;
  maxOutputTokens?: number;
  promptVersion?: string;
}

export interface StructuredResult<T> {
  object: T;
  usage: TokenUsage;
  finishReason: string;
  latency_ms: number;
  ttft_ms: number | null;
}

export interface Gateway {
  modelId: string;
  structured<T>(call: StructuredCall<T>): Promise<StructuredResult<T>>;
  /** estTokens: hold that much of the in-flight token budget while the chat request streams. */
  chatModel(cacheKey: string, estTokens?: number): LanguageModel;
}

interface SdkUsage {
  inputTokens?: number;
  outputTokens?: number;
  inputTokenDetails?: { cacheReadTokens?: number };
  outputTokenDetails?: { reasoningTokens?: number };
}

export function toTokenUsage(u: SdkUsage | undefined): TokenUsage {
  return {
    prompt_tokens: u?.inputTokens ?? 0,
    cached_tokens: u?.inputTokenDetails?.cacheReadTokens ?? 0,
    completion_tokens: u?.outputTokens ?? 0,
    reasoning_tokens: u?.outputTokenDetails?.reasoningTokens ?? 0,
  };
}

function retryable(e: unknown): { retry: boolean; status: number | null } {
  if (APICallError.isInstance(e)) return { retry: e.isRetryable, status: e.statusCode ?? null };
  return { retry: true, status: null }; // broken stream, network error, invalid JSON
}

export function createGateway(opts: {
  apiKey: string;
  baseURL: string;
  db: Db;
  fetch?: typeof fetch;
  backoffMs?: number[];
  modelId?: string;
  /** Max wait for the FIRST chunk: SubQ prefills and reasons silently before streaming (measured up to ~8.5 min). Default 25 min. */
  firstChunkMs?: number;
  /** Once streaming has started, abort and retry when no chunk arrives for this long. Default 3 min. */
  stallMs?: number;
  /** Hard cap per attempt (default 45 min). */
  totalMs?: number;
  /** Input tokens allowed in flight from this process (SubQ allows 5M per key). Default 4.5M. */
  tokenBudget?: number;
  /** How long to keep waiting out SubQ 429 rate limits (concurrent-token limit) before giving up. Default 3 min. */
  rateLimitWaitMs?: number;
}): Gateway {
  const modelId = opts.modelId ?? MODEL_ID;
  const backoff = opts.backoffMs ?? [1000, 4000, 16000];
  const firstChunkMs = opts.firstChunkMs ?? 25 * 60_000;
  const stallMs = opts.stallMs ?? 3 * 60_000;
  const totalMs = opts.totalMs ?? 45 * 60_000;
  const budget = new TokenBudget(opts.tokenBudget ?? 4_500_000);
  const wrapped = cacheKeyFetch(opts.fetch ?? globalThis.fetch, budget);
  const provider = createSubquadratic({ apiKey: opts.apiKey, baseURL: opts.baseURL, fetch: wrapped });
  const requests = new Semaphore(8); // SubQ allows 10 concurrent requests per key
  const rateLimitWaitMs = opts.rateLimitWaitMs ?? 3 * 60_000;

  async function structured<T>(c: StructuredCall<T>): Promise<StructuredResult<T>> {
    const releaseTokens = await budget.acquire(c.estTokens);
    const releaseSlot = await requests.acquire();
    const release = () => { releaseSlot(); releaseTokens(); };
    try {
      let last: unknown;
      let rateLimitedSince: number | null = null;
      let waitBeforeNext = 0;
      for (let attempt = 0; attempt <= backoff.length; attempt++) {
        if (waitBeforeNext) { await sleep(waitBeforeNext); waitBeforeNext = 0; }
        else if (attempt > 0) await sleep(backoff[attempt - 1]);
        const obs = startObservation(opts.db, c.trace_id, {
          type: "generation", name: c.name, parent_id: c.parent_id ?? null,
          input: { task: c.task.slice(0, 4000), cache_key: c.cacheKey, est_tokens: c.estTokens, attempt },
        });
        const t0 = Date.now();
        let ttft: number | null = null;
        const ac = new AbortController();
        let streamErr: unknown = null;
        const stall = (ms: number, what: string) => () => ac.abort(new Error(`stalled: ${what} from SubQ for ${Math.round(ms / 1000)} s`));
        let watchdog = setTimeout(stall(firstChunkMs, "no first chunk"), firstChunkMs);
        const cap = setTimeout(() => ac.abort(new Error(`stalled: exceeded ${Math.round(totalMs / 60000)} min`)), totalMs);
        try {
          const strict = toStrictJsonSchema(c.schema);
          const result = streamText({
            model: provider.chatModel(modelId),
            maxRetries: 0,
            instructions: c.system,
            messages: [
              { role: "user", content: c.prefix },
              { role: "user", content: c.task },
            ],
            output: Output.object({
              schema: jsonSchema<T>(strict as Parameters<typeof jsonSchema>[0], {
                validate: (v: unknown) => {
                  const r = c.schema.safeParse(v);
                  return r.success ? { success: true, value: r.data } : { success: false, error: r.error };
                },
              }),
            }),
            headers: { "x-session-id": c.cacheKey },
            maxOutputTokens: c.maxOutputTokens,
            providerOptions: { subquadratic: { reasoningEffort: c.effort, strictJsonSchema: true } },
            abortSignal: ac.signal,
            onChunk: ({ chunk }) => {
              // Only content counts as progress; bookkeeping chunks arrive before SubQ's (silent) reasoning ends.
              if (!["text-delta", "reasoning-delta", "tool-call", "tool-input-delta", "tool-input-start"].includes(chunk.type)) return;
              clearTimeout(watchdog);
              watchdog = setTimeout(stall(stallMs, "no data"), stallMs);
              if (ttft === null && (chunk.type === "text-delta" || chunk.type === "reasoning-delta")) ttft = Date.now() - t0;
            },
            onError: ({ error }) => {
              streamErr ??= error;
            },
          });
          const finishReason = String(await result.finishReason);
          const usage = toTokenUsage((await result.usage) as SdkUsage);
          const latency_ms = Date.now() - t0;
          if (finishReason === "length") {
            endObservation(opts.db, obs.id, { usage, model: modelId, prompt_version: c.promptVersion, latency_ms, level: "error", status_message: "truncated (finish_reason=length)" });
            throw new TruncatedError(`${c.name}: output hit max tokens`);
          }
          if (finishReason !== "stop") throw new Error(`stream ended with finish_reason=${finishReason}`);
          const object = (await result.output) as T;
          const summary = object && typeof object === "object"
            ? Object.fromEntries(Object.entries(object as Record<string, unknown>).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, (v as unknown[]).length]))
            : {};
          endObservation(opts.db, obs.id, {
            output: { finish_reason: finishReason, ttft_ms: ttft, summary }, usage, model: modelId, prompt_version: c.promptVersion, latency_ms,
          });
          return { object, usage, finishReason, latency_ms, ttft_ms: ttft };
        } catch (e) {
          if (e instanceof TruncatedError) throw e;
          const root = (streamErr ?? e) as Error; // the SDK wraps API errors; classify on the original
          const reason = ac.signal.aborted ? (ac.signal.reason as Error) : root;
          endObservation(opts.db, obs.id, {
            model: modelId, prompt_version: c.promptVersion, latency_ms: Date.now() - t0, level: "error",
            status_message: String(reason?.message ?? e).slice(0, 500),
          });
          last = reason;
          const r = ac.signal.aborted ? { retry: true, status: null } : retryable(root);
          if (!r.retry) throw new UpstreamError(`${c.name}: SubQ rejected the request: ${root.message}`, r.status);
          if (r.status === 429) {
            // Concurrent-token / rate limits: wait it out (honouring retry-after) without using up the normal retries.
            rateLimitedSince ??= Date.now();
            if (Date.now() - rateLimitedSince < rateLimitWaitMs) {
              const ra = Number((APICallError.isInstance(root) ? root.responseHeaders?.["retry-after"] : undefined) ?? NaN);
              waitBeforeNext = Math.min(Number.isFinite(ra) ? ra * 1000 : 5000, rateLimitWaitMs) || 1;
              attempt--;
              continue;
            }
          }
        } finally {
          clearTimeout(watchdog);
          clearTimeout(cap);
        }
      }
      throw new UpstreamError(`${c.name}: SubQ failed after ${backoff.length + 1} attempts: ${(last as Error)?.message}`, retryable(last).status);
    } finally {
      release();
    }
  }

  function chatModel(cacheKey: string, estTokens = 0): LanguageModel {
    const headers: Record<string, string> = { "x-session-id": cacheKey };
    if (estTokens) headers["x-eucop-est-tokens"] = String(estTokens);
    return createSubquadratic({ apiKey: opts.apiKey, baseURL: opts.baseURL, fetch: wrapped, headers }).chatModel(modelId);
  }

  return { modelId, structured, chatModel };
}

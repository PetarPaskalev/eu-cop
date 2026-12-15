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

/** Copies x-session-id into the JSON body as prompt_cache_key; strips temperature (SubQ requires the default). */
function cacheKeyFetch(base: typeof fetch): typeof fetch {
  return (async (url: RequestInfo | URL, init?: RequestInit) => {
    const headers = new Headers(init?.headers);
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
    return base(url, { ...init, headers, body });
  }) as typeof fetch;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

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
  chatModel(cacheKey: string): LanguageModel;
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
}): Gateway {
  const modelId = opts.modelId ?? MODEL_ID;
  const backoff = opts.backoffMs ?? [1000, 4000, 16000];
  const firstChunkMs = opts.firstChunkMs ?? 25 * 60_000;
  const stallMs = opts.stallMs ?? 3 * 60_000;
  const totalMs = opts.totalMs ?? 45 * 60_000;
  const wrapped = cacheKeyFetch(opts.fetch ?? globalThis.fetch);
  const provider = createSubquadratic({ apiKey: opts.apiKey, baseURL: opts.baseURL, fetch: wrapped });
  const large = new Semaphore(1);
  const small = new Semaphore(4);

  async function structured<T>(c: StructuredCall<T>): Promise<StructuredResult<T>> {
    const release = await (c.estTokens > LARGE_REQUEST_TOKENS ? large : small).acquire();
    try {
      let last: unknown;
      for (let attempt = 0; attempt <= backoff.length; attempt++) {
        if (attempt > 0) await sleep(backoff[attempt - 1]);
        const obs = startObservation(opts.db, c.trace_id, {
          type: "generation", name: c.name, parent_id: c.parent_id ?? null,
          input: { task: c.task.slice(0, 4000), cache_key: c.cacheKey, est_tokens: c.estTokens, attempt },
        });
        const t0 = Date.now();
        let ttft: number | null = null;
        const ac = new AbortController();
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
            onError: () => {},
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
          endObservation(opts.db, obs.id, {
            output: { finish_reason: finishReason, ttft_ms: ttft }, usage, model: modelId, prompt_version: c.promptVersion, latency_ms,
          });
          return { object, usage, finishReason, latency_ms, ttft_ms: ttft };
        } catch (e) {
          if (e instanceof TruncatedError) throw e;
          const reason = ac.signal.aborted ? (ac.signal.reason as Error) : (e as Error);
          endObservation(opts.db, obs.id, {
            model: modelId, prompt_version: c.promptVersion, latency_ms: Date.now() - t0, level: "error",
            status_message: String(reason?.message ?? e).slice(0, 500),
          });
          last = ac.signal.aborted ? reason : e;
          const r = ac.signal.aborted ? { retry: true, status: null } : retryable(e);
          if (!r.retry) throw new UpstreamError(`${c.name}: SubQ rejected the request: ${(e as Error).message}`, r.status);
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

  function chatModel(cacheKey: string): LanguageModel {
    return createSubquadratic({ apiKey: opts.apiKey, baseURL: opts.baseURL, fetch: wrapped, headers: { "x-session-id": cacheKey } })
      .chatModel(modelId);
  }

  return { modelId, structured, chatModel };
}

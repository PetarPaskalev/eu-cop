import { test } from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import { createGateway, TruncatedError, UpstreamError, type StructuredCall } from "../src/subq/gateway.ts";
import { openDb } from "../src/store/db.ts";
import { startTrace, getTrace } from "../src/store/traces.ts";

type Recorded = { url: string; headers: Record<string, string>; body: Record<string, unknown> };

/** OpenAI-compatible SSE stream: content chunks, then a finish chunk with usage, then [DONE] (unless cut). */
function sse(content: string, opts: { finish?: string; cached?: number; cut?: boolean; delayMs?: number; onDone?: () => void } = {}): Response {
  const enc = new TextEncoder();
  const chunk = (o: unknown) => enc.encode(`data: ${JSON.stringify(o)}\n\n`);
  const base = { id: "c1", object: "chat.completion.chunk", created: 1, model: "subq-savant-1.4" };
  const stream = new ReadableStream({
    async start(ctrl) {
      if (opts.delayMs) await new Promise((r) => setTimeout(r, opts.delayMs));
      ctrl.enqueue(chunk({ ...base, choices: [{ index: 0, delta: { role: "assistant", content } }] }));
      if (opts.cut) { ctrl.close(); return; }
      ctrl.enqueue(chunk({
        ...base,
        choices: [{ index: 0, delta: {}, finish_reason: opts.finish ?? "stop" }],
        usage: {
          prompt_tokens: 1000, completion_tokens: 40, total_tokens: 1040,
          prompt_tokens_details: { cached_tokens: opts.cached ?? 0 }, completion_tokens_details: { reasoning_tokens: 7 },
        },
      }));
      ctrl.enqueue(enc.encode("data: [DONE]\n\n"));
      opts.onDone?.();
      ctrl.close();
    },
  });
  return new Response(stream, { status: 200, headers: { "content-type": "text/event-stream" } });
}

function fakeFetch(responses: Array<() => Response>, rec: Recorded[] = []) {
  let i = 0;
  const f = async (url: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const h = new Headers(init?.headers);
    const headers: Record<string, string> = {};
    h.forEach((v, k) => (headers[k] = v));
    rec.push({ url: String(url), headers, body: JSON.parse(String(init?.body ?? "{}")) });
    const make = responses[Math.min(i++, responses.length - 1)];
    return make();
  };
  return f as typeof fetch;
}

const Schema = z.object({ answer: z.string() });
const ok = () => sse(JSON.stringify({ answer: "hi" }), { cached: 900 });
const err = (status: number) => () => new Response(JSON.stringify({ error: { message: "x" } }), { status, headers: { "content-type": "application/json" } });

function setup(responses: Array<() => Response>, rec: Recorded[] = []) {
  const db = openDb(":memory:");
  const gw = createGateway({ apiKey: "test-key", baseURL: "https://api.subq.test/v1", fetch: fakeFetch(responses, rec), db, backoffMs: [0, 0, 0] });
  const trace = startTrace(db, { name: "t", kind: "audit", metadata: {} });
  const call = (extra: Partial<StructuredCall<z.infer<typeof Schema>>> = {}) =>
    gw.structured<z.infer<typeof Schema>>({ schema: Schema, system: "sys", prefix: "PREFIX", task: "TASK", cacheKey: "ck-123", trace_id: trace.id, name: "stage1", effort: "high", estTokens: 10_000, ...extra });
  return { db, gw, trace, call };
}

test("gateway: sends prompt_cache_key in the body and x-session-id header, no temperature, reasoning_effort high", async () => {
  const rec: Recorded[] = [];
  const { call } = setup([ok], rec);
  const res = await call();
  assert.equal(res.object.answer, "hi");
  const r = rec[0];
  assert.match(r.url, /\/chat\/completions$/);
  assert.equal(r.body.prompt_cache_key, "ck-123");
  assert.equal(r.headers["x-session-id"], "ck-123");
  assert.equal(r.body.temperature, undefined);
  assert.equal(r.body.reasoning_effort, "high");
  assert.equal(r.body.model, "subq-savant-1.4");
  const msgs = r.body.messages as Array<{ role: string; content: string }>;
  assert.equal(msgs[0].role, "system");
  assert.ok(JSON.stringify(msgs).indexOf("PREFIX") < JSON.stringify(msgs).indexOf("TASK"), "prefix before task");
});

test("gateway: a 429 then a 200 resolves after 2 calls", async () => {
  const rec: Recorded[] = [];
  const { call } = setup([err(429), ok], rec);
  await call();
  assert.equal(rec.length, 2);
});

test("gateway: 4 consecutive 500s reject with UpstreamError", async () => {
  const rec: Recorded[] = [];
  const { call } = setup([err(500)], rec);
  await assert.rejects(call(), UpstreamError);
  assert.equal(rec.length, 4);
});

test("gateway: a stream that ends without [DONE] is retried", async () => {
  const rec: Recorded[] = [];
  const { call } = setup([() => sse('{"answer":"h', { cut: true }), ok], rec);
  const res = await call();
  assert.equal(res.object.answer, "hi");
  assert.equal(rec.length, 2);
});

test('gateway: finish_reason "length" rejects with TruncatedError (no retry)', async () => {
  const rec: Recorded[] = [];
  const { call } = setup([() => sse('{"answer":"tr', { finish: "length" })], rec);
  await assert.rejects(call(), TruncatedError);
  assert.equal(rec.length, 1);
});

test("gateway: stores a generation observation with cached tokens, cost and prompt version", async () => {
  const { db, call, trace } = setup([ok]);
  await call({ promptVersion: "pv1" });
  const t = getTrace(db, trace.id)!;
  const g = t.observations.find((o) => o.type === "generation")!;
  assert.equal(g.name, "stage1");
  assert.equal(g.usage!.cached_tokens, 900);
  assert.equal(g.usage!.prompt_tokens, 1000);
  assert.equal(g.usage!.reasoning_tokens, 7);
  assert.equal(g.prompt_version, "pv1");
  assert.equal(g.model, "subq-savant-1.4");
  assert.ok(g.cost_usd! > 0);
});

test("gateway: failed calls are recorded as error observations", async () => {
  const { db, call, trace } = setup([err(500)]);
  await assert.rejects(call());
  const g = getTrace(db, trace.id)!.observations.find((o) => o.type === "generation")!;
  assert.equal(g.level, "error");
});

test("gateway: two calls that together exceed the token budget never overlap", async () => {
  let active = 0;
  let maxActive = 0;
  const slow = () => {
    active++;
    maxActive = Math.max(maxActive, active);
    return sse(JSON.stringify({ answer: "x" }), { delayMs: 30, onDone: () => active-- });
  };
  const { call } = setup([slow, slow]);
  await Promise.all([call({ estTokens: 3_000_000 }), call({ estTokens: 3_000_000 })]);
  assert.equal(maxActive, 1, "3M + 3M exceeds the 4.5M in-flight budget");
});

test("gateway: ttft_ms measures the first content or reasoning delta, not stream start", async () => {
  const { call } = setup([() => sse(JSON.stringify({ answer: "x" }), { delayMs: 40 })]);
  const res = await call();
  assert.ok(res.ttft_ms !== null && res.ttft_ms >= 35, `ttft_ms=${res.ttft_ms}`);
});

test("gateway: no first chunk within firstChunkMs → aborted and retried, then UpstreamError", async () => {
  const rec: Recorded[] = [];
  const hang = () => new Response(new ReadableStream({ start() {} }), { status: 200, headers: { "content-type": "text/event-stream" } });
  const db = openDb(":memory:");
  const gw = createGateway({ apiKey: "k", baseURL: "https://api.subq.test/v1", fetch: fakeFetch([hang], rec), db, backoffMs: [0, 0], firstChunkMs: 60, stallMs: 10_000 });
  const trace = startTrace(db, { name: "t", kind: "audit", metadata: {} });
  const t0 = Date.now();
  await assert.rejects(gw.structured({ schema: Schema, system: "s", prefix: "p", task: "t", cacheKey: "k", trace_id: trace.id, name: "stage1", effort: "high", estTokens: 1 }), UpstreamError);
  assert.equal(rec.length, 3);
  assert.ok(Date.now() - t0 < 5000);
  const obs = getTrace(db, trace.id)!.observations;
  assert.ok(obs.every((o) => o.level === "error" && /stall/i.test(o.status_message ?? "")), "each attempt records the stall");
});

test("gateway: silence before the first chunk is allowed up to firstChunkMs (SubQ reasons silently), but a gap after streaming starts trips stallMs", async () => {
  const enc = new TextEncoder();
  const base = { id: "c1", object: "chat.completion.chunk", created: 1, model: "subq-savant-1.4" };
  const slowStart = () => new Response(new ReadableStream({
    async start(ctrl) {
      await new Promise((r) => setTimeout(r, 120)); // silent "reasoning" longer than stallMs
      ctrl.enqueue(enc.encode(`data: ${JSON.stringify({ ...base, choices: [{ index: 0, delta: { role: "assistant", content: JSON.stringify({ answer: "ok" }) } }] })}\n\n`));
      ctrl.enqueue(enc.encode(`data: ${JSON.stringify({ ...base, choices: [{ index: 0, delta: {}, finish_reason: "stop" }], usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 } })}\n\n`));
      ctrl.enqueue(enc.encode("data: [DONE]\n\n"));
      ctrl.close();
    },
  }), { status: 200, headers: { "content-type": "text/event-stream" } });
  const db = openDb(":memory:");
  const trace = startTrace(db, { name: "t", kind: "audit", metadata: {} });
  const gw = createGateway({ apiKey: "k", baseURL: "https://api.subq.test/v1", fetch: fakeFetch([slowStart]), db, backoffMs: [], firstChunkMs: 5_000, stallMs: 50 });
  const r = await gw.structured({ schema: Schema, system: "s", prefix: "p", task: "t", cacheKey: "k", trace_id: trace.id, name: "stage1", effort: "high", estTokens: 1 });
  assert.equal(r.object.answer, "ok");
  const startsThenHangs = () => new Response(new ReadableStream({
    start(ctrl) { ctrl.enqueue(enc.encode(`data: ${JSON.stringify({ ...base, choices: [{ index: 0, delta: { role: "assistant", content: "{" } }] })}\n\n`)); },
  }), { status: 200, headers: { "content-type": "text/event-stream" } });
  const gw2 = createGateway({ apiKey: "k", baseURL: "https://api.subq.test/v1", fetch: fakeFetch([startsThenHangs]), db, backoffMs: [], firstChunkMs: 5_000, stallMs: 50 });
  const t0 = Date.now();
  await assert.rejects(gw2.structured({ schema: Schema, system: "s", prefix: "p", task: "t", cacheKey: "k", trace_id: trace.id, name: "stage1", effort: "high", estTokens: 1 }), UpstreamError);
  assert.ok(Date.now() - t0 < 3000, "the gap after streaming started was caught by stallMs");
});

test("gateway: a token budget keeps concurrent input under the limit (2M + 2M fit in 4.5M, a third waits)", async () => {
  let active = 0;
  let maxActive = 0;
  const slow = () => {
    active++;
    maxActive = Math.max(maxActive, active);
    return sse(JSON.stringify({ answer: "x" }), { delayMs: 30, onDone: () => active-- });
  };
  const db = openDb(":memory:");
  const gw = createGateway({ apiKey: "k", baseURL: "https://api.subq.test/v1", fetch: fakeFetch([slow, slow, slow]), db, backoffMs: [0], tokenBudget: 4_500_000 });
  const trace = startTrace(db, { name: "t", kind: "audit", metadata: {} });
  const call = () => gw.structured({ schema: Schema, system: "s", prefix: "p", task: "t", cacheKey: "k", trace_id: trace.id, name: "x", effort: "low", estTokens: 2_000_000 });
  await Promise.all([call(), call(), call()]);
  assert.equal(maxActive, 2);
});

test("gateway: SubQ's concurrent-token 429 is waited out (retry-after) beyond the normal retry count", async () => {
  const rec: Recorded[] = [];
  const busy = () => new Response(JSON.stringify({ error: { type: "rate_limit_error", message: "Concurrent input tokens limit exceeded" } }), { status: 429, headers: { "content-type": "application/json", "retry-after": "0" } });
  const db = openDb(":memory:");
  const gw = createGateway({ apiKey: "k", baseURL: "https://api.subq.test/v1", fetch: fakeFetch([busy, busy, busy, busy, busy, ok], rec), db, backoffMs: [0, 0, 0], rateLimitWaitMs: 5_000 });
  const trace = startTrace(db, { name: "t", kind: "audit", metadata: {} });
  const r = await gw.structured({ schema: Schema, system: "s", prefix: "p", task: "t", cacheKey: "k", trace_id: trace.id, name: "x", effort: "low", estTokens: 10 });
  assert.equal(r.object.answer, "hi");
  assert.equal(rec.length, 6);
});

test("gateway: chat streams share the token budget (a 3M chat waits for a 3M audit call)", async () => {
  const { streamText } = await import("ai");
  let active = 0;
  let maxActive = 0;
  const slow = () => {
    active++;
    maxActive = Math.max(maxActive, active);
    return sse(JSON.stringify({ answer: "x" }), { delayMs: 40, onDone: () => active-- });
  };
  const db = openDb(":memory:");
  const gw = createGateway({ apiKey: "k", baseURL: "https://api.subq.test/v1", fetch: fakeFetch([slow, slow]), db, backoffMs: [0], tokenBudget: 4_500_000 });
  const trace = startTrace(db, { name: "t", kind: "audit", metadata: {} });
  const audit = gw.structured({ schema: Schema, system: "s", prefix: "p", task: "t", cacheKey: "k", trace_id: trace.id, name: "x", effort: "low", estTokens: 3_000_000 });
  await new Promise((r) => setTimeout(r, 5));
  const chat = streamText({ model: gw.chatModel("k", 3_000_000), prompt: "hi" });
  await Promise.all([audit, chat.text]);
  assert.equal(maxActive, 1);
});

test("review fix: a chat stream abandoned by the client releases its token budget", async () => {
  const { streamText } = await import("ai");
  const endless = () => new Response(new ReadableStream({
    start(ctrl) {
      const enc = new TextEncoder();
      ctrl.enqueue(enc.encode(`data: ${JSON.stringify({ id: "c", object: "chat.completion.chunk", created: 1, model: "m", choices: [{ index: 0, delta: { role: "assistant", content: "partial" } }] })}\n\n`));
    },
  }), { status: 200, headers: { "content-type": "text/event-stream" } });
  const db = openDb(":memory:");
  const gw = createGateway({ apiKey: "k", baseURL: "https://api.subq.test/v1", fetch: fakeFetch([endless, ok]), db, backoffMs: [0], tokenBudget: 4_500_000 });
  const ac = new AbortController(); // the HTTP request's signal (forwarded by the chat route)
  const chat = streamText({ model: gw.chatModel("k", 3_000_000), prompt: "hi", abortSignal: ac.signal, onError: () => {} });
  const reader = chat.textStream.getReader();
  await reader.read(); // first chunk arrived, budget held
  ac.abort(); // the browser tab closed → the server request aborts
  await reader.cancel().catch(() => {});
  const trace = startTrace(db, { name: "t", kind: "audit", metadata: {} });
  const next = gw.structured({ schema: Schema, system: "s", prefix: "p", task: "t", cacheKey: "k", trace_id: trace.id, name: "x", effort: "low", estTokens: 3_000_000 });
  const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error("budget leaked: audit still waiting")), 2000));
  await Promise.race([next, timeout]);
});

test("gateway: generation observations record a summary of the structured output (e.g. how many findings)", async () => {
  const { db, trace } = setup([() => sse(JSON.stringify({ answer: "hi" }))]);
  const gw2 = createGateway({ apiKey: "k", baseURL: "https://api.subq.test/v1", fetch: fakeFetch([() => sse(JSON.stringify({ findings: [{ a: 1 }, { a: 2 }] }))]), db, backoffMs: [] });
  const { z: zz } = await import("zod");
  await gw2.structured({ schema: zz.object({ findings: zz.array(zz.object({ a: zz.number() })) }), system: "s", prefix: "p", task: "t", cacheKey: "k", trace_id: trace.id, name: "stage2", effort: "low", estTokens: 1 });
  const g = getTrace(db, trace.id)!.observations.find((o) => o.name === "stage2")!;
  assert.deepEqual((g.output as { summary: Record<string, number> }).summary, { findings: 2 });
});

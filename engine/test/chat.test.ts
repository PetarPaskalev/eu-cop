import { test } from "node:test";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import { simulateReadableStream, type LanguageModel } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { chatTools, handleChat, type ChatContext } from "../src/chat/agent.ts";
import { openDb } from "../src/store/db.ts";
import { createAudit, updateAudit, getAudit } from "../src/store/audits.ts";
import { listTraces } from "../src/store/traces.ts";
import { loadCorpus } from "../src/corpus/load.ts";
import { packRepo } from "../src/pack/pack.ts";
import { loadPrompts } from "../src/audit/prompts.ts";
import { buildPrefix } from "../src/prompt/build.ts";
import { createRunner } from "../src/server/jobs.ts";
import { ENGINE_ROOT } from "../src/env.ts";
import type { Gateway } from "../src/subq/gateway.ts";

const corpus = loadCorpus();
const MINI = resolve(ENGINE_ROOT, "test/fixtures/mini-repo");
const fake = JSON.parse(readFileSync(resolve(ENGINE_ROOT, "test/fixtures/fake-audit.json"), "utf8"));

function mockModel(text: string, seen: { prompts: unknown[] }) {
  return new MockLanguageModelV4({
    doStream: async (opts: unknown) => {
      seen.prompts.push((opts as { prompt: unknown }).prompt);
      return {
        stream: simulateReadableStream({
          chunks: [
            { type: "text-start", id: "t1" },
            { type: "text-delta", id: "t1", delta: text },
            { type: "text-end", id: "t1" },
            { type: "finish", finishReason: { unified: "stop", raw: undefined }, logprobs: undefined,
              usage: { inputTokens: { total: 900, noCache: 100, cacheRead: 800, cacheWrite: undefined }, outputTokens: { total: 20, text: 20, reasoning: undefined } } },
          ],
        }),
      };
    },
  });
}

function setup(text = "You're talking to EU Cop, an AI system (SubQ Savant). Not legal advice.") {
  const db = openDb(":memory:");
  const a = createAudit(db, { kind: "path", value: MINI });
  const prompts = loadPrompts();
  const pack = packRepo(MINI);
  const pre = buildPrefix(corpus, pack, prompts.version);
  const findings = fake.findings.map((f: object) => ({ ...f, citation_check: { evidence_ok: true, quotes_ok: true, draft_only: false } }));
  updateAudit(db, a.id, { status: "done", stage: "done", profile: fake.profile, findings, cache_key: pre.cacheKey });
  const seen = { prompts: [] as unknown[], keys: [] as string[] };
  const gateway: Gateway = {
    modelId: "mock",
    structured: async () => { throw new Error("not used"); },
    chatModel: (key: string) => { seen.keys.push(key); return mockModel(text, seen) as unknown as LanguageModel; },
  };
  const enqueued: string[] = [];
  const runner = { ...createRunner(async () => {}), enqueue: (id: string) => void enqueued.push(id) };
  const ctx: ChatContext = { db, corpus, gateway, runner, audit: getAudit(db, a.id)!, pack, prompts, today: "2026-12-15" };
  return { ctx, seen, enqueued, pre, db };
}

function fakeWriter() {
  const parts: Array<{ type: string; id?: string; data?: any }> = [];
  return { parts, writer: { write: (p: any) => parts.push(p), merge: () => {}, onError: undefined } as any };
}

test("chat tools: open_file returns numbered lines and rejects paths outside the repo", async () => {
  const { ctx } = setup();
  const t = chatTools(ctx, fakeWriter().writer);
  const ok = (await t.open_file.execute!({ path: "app/signup/page.tsx", start: 1, end: 2 }, {} as any)) as { lines: string[] };
  assert.deepEqual(ok.lines, ["1| export default function Signup() {", "2|   const minAge = 13;"]);
  const bad = (await t.open_file.execute!({ path: "../../etc/passwd", start: 1, end: 1 }, {} as any)) as { error?: string };
  assert.ok(bad.error);
});

test("chat tools: get_provision returns the article text", async () => {
  const { ctx } = setup();
  const r = (await chatTools(ctx, fakeWriter().writer).get_provision.execute!({ law_id: "ai-act", article: "Art. 50" }, {} as any)) as { text: string; status: string };
  assert.match(r.text, /natural persons/);
  assert.equal(r.status, "in_force");
});

test("chat tools: propose_override emits an approval card and changes nothing", async () => {
  const { ctx, enqueued, db } = setup();
  const w = fakeWriter();
  const r = (await chatTools(ctx, w.writer).propose_override.execute!(
    { field: "jurisdictions.BG", to: "false", note: "we don't serve Bulgaria", title: "Remove Bulgaria from the profile?" }, {} as any)) as { proposed: boolean };
  assert.equal(r.proposed, true);
  const card = w.parts.find((p) => p.type === "data-action")!;
  assert.equal(card.data.kind, "override_profile");
  assert.equal(card.data.title, "Remove Bulgaria from the profile?");
  assert.equal(card.data.fields.Field, "jurisdictions.BG");
  assert.equal(card.data.fields.From, "BG (0.9)");
  assert.equal(card.data.fields.To, "false");
  assert.deepEqual(card.data.payload.overrides, [{ field: "jurisdictions.BG", value: "false", note: "we don't serve Bulgaria" }]);
  assert.ok(card.id);
  assert.equal(enqueued.length, 0, "nothing runs until the user approves");
  assert.equal(getAudit(db, ctx.audit.id)!.revision, 1);
});

test("chat tools: propose_export emits an export card", async () => {
  const { ctx } = setup();
  const w = fakeWriter();
  await chatTools(ctx, w.writer).propose_export.execute!({ file: "vault.zip", title: "Download the Obsidian vault?" }, {} as any);
  const card = w.parts.find((p) => p.type === "data-action")!;
  assert.equal(card.data.kind, "export");
  assert.deepEqual(card.data.payload, { file: "vault.zip" });
});

test("chat: streams the answer, reuses the audit's cache key and prefix, and records a chat trace", async () => {
  const { ctx, seen, pre, db } = setup();
  const res = await handleChat({ messages: [{ id: "u1", role: "user", parts: [{ type: "text", text: "Why does Bulgarian law apply?" }] }] }, ctx);
  const body = await res.text();
  assert.match(res.headers.get("content-type") ?? "", /text\/event-stream/);
  assert.match(body, /SubQ Savant/);
  assert.deepEqual(seen.keys, [pre.cacheKey]);
  const prompt = JSON.stringify(seen.prompts[0]);
  assert.ok(prompt.includes("<LAW corpus_version"), "law + repo prefix is sent");
  assert.ok(prompt.indexOf("<REPO") < prompt.indexOf("Why does Bulgarian law apply?"));
  const traces = listTraces(db, { audit_id: ctx.audit.id, kind: "chat" });
  assert.equal(traces.length, 1);
});

test("chat route: POST /api/audits/:id/chat streams; unknown audit 404; unfinished audit 409", async () => {
  const { createApp } = await import("../src/server/app.ts");
  const { registerChatRoutes } = await import("../src/chat/routes.ts");
  const { ctx, db } = setup();
  const app = createApp({
    db, corpus, runner: ctx.runner, allowedRoots: [MINI], webOrigin: "http://localhost:3000",
    extend: (a) => registerChatRoutes(a, { db, corpus, gateway: ctx.gateway, runner: ctx.runner, sourceDir: (x) => x.source.value }),
  });
  const body = JSON.stringify({ messages: [{ id: "u1", role: "user", parts: [{ type: "text", text: "hi" }] }] });
  const ok = await app.request(`/api/audits/${ctx.audit.id}/chat`, { method: "POST", body, headers: { "content-type": "application/json", origin: "http://localhost:3000" } });
  assert.equal(ok.status, 200);
  assert.match(await ok.text(), /SubQ Savant/);
  assert.equal((await app.request("/api/audits/nope/chat", { method: "POST", body, headers: { "content-type": "application/json" } })).status, 404);
  const pending = createAudit(db, { kind: "path", value: MINI });
  assert.equal((await app.request(`/api/audits/${pending.id}/chat`, { method: "POST", body, headers: { "content-type": "application/json" } })).status, 409);
});

test("chat: a SubQ rate limit becomes a friendly message in the stream", async () => {
  const { APICallError } = await import("ai");
  const { ctx } = setup();
  const busyModel = new MockLanguageModelV4({
    doStream: async () => { throw new APICallError({ message: "Concurrent input tokens limit exceeded", url: "x", requestBodyValues: {}, statusCode: 429, isRetryable: true }); },
  });
  const gateway = { ...ctx.gateway, chatModel: () => busyModel as unknown as LanguageModel };
  const res = await handleChat({ messages: [{ id: "u1", role: "user", parts: [{ type: "text", text: "hi" }] }] }, { ...ctx, gateway });
  assert.match(await res.text(), /SubQ is busy/);
});

test("review fix: the chat route forwards the HTTP request's abort signal to the model call", async () => {
  const { ctx } = setup();
  let seen: AbortSignal | undefined;
  const model = new MockLanguageModelV4({
    doStream: async (opts: unknown) => {
      seen = (opts as { abortSignal?: AbortSignal }).abortSignal;
      return { stream: simulateReadableStream({ chunks: [{ type: "text-start", id: "t" }, { type: "text-delta", id: "t", delta: "ok" }, { type: "text-end", id: "t" }, { type: "finish", finishReason: { unified: "stop", raw: undefined }, logprobs: undefined, usage: { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: undefined }, outputTokens: { total: 1, text: 1, reasoning: undefined } } }] }) };
    },
  });
  const ac = new AbortController();
  const res = await handleChat({ messages: [{ id: "u1", role: "user", parts: [{ type: "text", text: "hi" }] }] }, { ...ctx, gateway: { ...ctx.gateway, chatModel: () => model as unknown as LanguageModel } }, ac.signal);
  await res.text();
  assert.ok(seen, "an abort signal reaches the model");
  ac.abort();
  assert.equal(seen!.aborted, true, "aborting the request aborts the SubQ call");
});

test("chat tools: ask_clarifying emits a data-clarify card with 2–4 options", async () => {
  const { ctx } = setup();
  const w = fakeWriter();
  const t = chatTools(ctx, w.writer);
  const r = (await t.ask_clarifying.execute!({ question: "Which Bulgaria finding do you mean?", options: ["Age gate (чл. 25в)", "ЕГН exposure (чл. 25ж)"] }, {} as any)) as { asked: boolean };
  assert.equal(r.asked, true);
  const card = w.parts.find((p) => p.type === "data-clarify")!;
  assert.equal(card.data.question, "Which Bulgaria finding do you mean?");
  assert.deepEqual(card.data.options, ["Age gate (чл. 25в)", "ЕГН exposure (чл. 25ж)"]);
  assert.ok(card.id);
});

test("chat: very long histories are trimmed (oldest turns first) so the prefix and context stay safe", async () => {
  const { trimHistory } = await import("../src/chat/agent.ts");
  const big = (i: number) => ({ id: `m${i}`, role: i % 2 ? "assistant" : "user", parts: [{ type: "text", text: `${i} ` + "x".repeat(40_000) }] });
  const msgs = Array.from({ length: 30 }, (_, i) => big(i)) as never[];
  const kept = trimHistory(msgs, 150_000);
  assert.ok(kept.length < msgs.length);
  assert.equal((kept.at(-1) as { id: string }).id, "m29", "the newest message is always kept");
  assert.equal((kept[0] as { role: string }).role, "user", "history starts on a user turn");
  assert.deepEqual(trimHistory(msgs.slice(0, 3), 150_000), msgs.slice(0, 3), "short histories untouched");
});

test("chat: a completed turn ends its trace (ended_at set)", async () => {
  const { ctx, db } = setup();
  const res = await handleChat({ messages: [{ id: "u1", role: "user", parts: [{ type: "text", text: "hi" }] }] }, ctx);
  await res.text();
  await new Promise((r) => setTimeout(r, 20));
  const t = listTraces(db, { audit_id: ctx.audit.id, kind: "chat" })[0];
  assert.ok(t.ended_at, "chat trace ended");
});

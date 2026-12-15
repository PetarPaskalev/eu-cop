// Chat agent over the audit's cached context. The request starts with exactly the audit's [system][LAW][REPO]
// prefix and cache key, so every turn is a SubQ cache hit. It never changes anything itself: propose_* tools emit
// `data-action` approval cards that the web app executes only after the user presses Approve.
import {
  streamText, tool, isStepCount, convertToModelMessages, createUIMessageStream, createUIMessageStreamResponse,
  toUIMessageStream, type UIMessage, type UIMessageStreamWriter, type ModelMessage,
} from "ai";
import { z } from "zod";
import type { Db } from "../store/db.ts";
import { startTrace, startObservation, endObservation, endTrace } from "../store/traces.ts";
import type { Corpus } from "../corpus/load.ts";
import { getLaw } from "../corpus/load.ts";
import { findArticle } from "../corpus/articles.ts";
import { readLines, type Pack } from "../pack/pack.ts";
import { buildPrefix } from "../prompt/build.ts";
import type { Prompts } from "../audit/prompts.ts";
import { toTokenUsage, type Gateway } from "../subq/gateway.ts";
import type { AuditRunner } from "../server/jobs.ts";
import type { AuditRecord, Finding } from "../contract.ts";

export interface ChatContext {
  db: Db;
  corpus: Corpus;
  gateway: Gateway;
  runner: AuditRunner;
  audit: AuditRecord;
  pack: Pack;
  prompts: Prompts;
  today?: string;
}

const EXPORTS = ["results.sarif", "vault.zip", "audit.canvas", "summary.md"] as const;

function currentValue(a: AuditRecord, field: string): string {
  const p = a.profile;
  if (!p) return "unknown";
  const [head, sub] = field.split(".");
  if (head === "jurisdictions" && sub) {
    const j = p.jurisdictions.find((x) => x.code === sub.toUpperCase());
    return j ? `${j.code} (${j.confidence})` : "not targeted";
  }
  if (head === "business_model") return p.business_model.value;
  if (head === "minors") return p.minors.value;
  return "see profile";
}

const summary = (f: Finding) => ({ id: f.id, title: f.title, severity: f.severity, jurisdictions: f.jurisdictions, laws: f.chain.provisions.map((p) => `${p.law_id} ${p.article}`) });

export function chatTools(ctx: ChatContext, writer: UIMessageStreamWriter) {
  return {
    open_file: tool({
      description: "Open lines of a file in the audited repository (1-based, inclusive). Max 200 lines.",
      inputSchema: z.object({ path: z.string(), start: z.number().int(), end: z.number().int() }),
      execute: async ({ path, start, end }) => {
        const e = Math.min(end, start + 199);
        const lines = readLines(ctx.pack, path, start, e);
        if (!lines) return { error: `${path}:${start}-${e} is not in the audited repository` };
        return { path, start, end: e, lines: lines.map((l, i) => `${start + i}| ${l}`) };
      },
    }),
    get_provision: tool({
      description: "Get the full text of a law article from the corpus, e.g. law_id 'bg-zzld', article 'чл. 25в'.",
      inputSchema: z.object({ law_id: z.string(), article: z.string() }),
      execute: async ({ law_id, article }) => {
        const law = getLaw(ctx.corpus, law_id);
        const hit = law ? findArticle(law, article) : null;
        if (!law || !hit) return { error: `${law_id} ${article} not found` };
        return { law_id, label: hit.label, status: law.meta.status, text: hit.text.slice(0, 8000) };
      },
    }),
    get_finding: tool({
      description: "Get one finding of this audit with its full reasoning chain.",
      inputSchema: z.object({ id: z.string() }),
      execute: async ({ id }) => ctx.audit.findings.find((f) => f.id === id) ?? { error: `no finding ${id}` },
    }),
    list_findings: tool({
      description: "List this audit's findings, optionally filtered by severity or jurisdiction code.",
      inputSchema: z.object({ severity: z.enum(["critical", "high", "medium", "low"]).optional(), jurisdiction: z.string().optional() }),
      execute: async ({ severity, jurisdiction }) =>
        ctx.audit.findings
          .filter((f) => (!severity || f.severity === severity) && (!jurisdiction || f.jurisdictions.includes(jurisdiction.toUpperCase())))
          .map(summary),
    }),
    propose_override: tool({
      description: "Propose a correction to the applicability profile (e.g. field 'jurisdictions.BG' to 'false', 'business_model' to 'b2b', 'minors' to 'no'). Shows the user an Approve card; nothing changes until they approve.",
      inputSchema: z.object({ field: z.string(), to: z.string(), note: z.string(), title: z.string() }),
      execute: async ({ field, to, note, title }) => {
        const id = `action-${crypto.randomUUID()}`;
        writer.write({
          type: "data-action", id,
          data: {
            kind: "override_profile", title,
            fields: { Field: field, From: currentValue(ctx.audit, field), To: to, Effect: "Re-checks the findings on the cached context (stage 2 only)" },
            payload: { overrides: [...ctx.audit.overrides.filter((o) => o.field !== field), { field, value: to, note }] },
          },
        });
        return { proposed: true, action_id: id, note: "The user sees an Approve card. Nothing has changed yet." };
      },
    }),
    ask_clarifying: tool({
      description: "Ask the person ONE short clarifying question with 2–4 options when the request is ambiguous or names something you cannot find. Shows option chips; their pick arrives as the next message.",
      inputSchema: z.object({ question: z.string(), options: z.array(z.string()).min(2).max(4) }),
      execute: async ({ question, options }) => {
        const id = `clarify-${crypto.randomUUID()}`;
        writer.write({ type: "data-clarify", id, data: { question, options } });
        return { asked: true, clarify_id: id, note: "Wait for the person's choice before answering." };
      },
    }),
    propose_export: tool({
      description: "Offer the user a download of the audit: results.sarif (GitHub code scanning), vault.zip (Obsidian vault), audit.canvas (Obsidian canvas) or summary.md.",
      inputSchema: z.object({ file: z.enum(EXPORTS), title: z.string() }),
      execute: async ({ file, title }) => {
        const id = `action-${crypto.randomUUID()}`;
        writer.write({ type: "data-action", id, data: { kind: "export", title, fields: { File: file }, payload: { file } } });
        return { proposed: true, action_id: id };
      },
    }),
  };
}

/** Keeps the newest turns within ~maxTokens (chars/4), dropping the oldest first; history starts on a user turn. */
export function trimHistory(messages: UIMessage[], maxTokens = 150_000): UIMessage[] {
  const size = (m: UIMessage) => Math.ceil(JSON.stringify(m).length / 4);
  let total = messages.reduce((s, m) => s + size(m), 0);
  if (total <= maxTokens) return messages;
  let start = 0;
  while (start < messages.length - 1 && total > maxTokens) total -= size(messages[start++]);
  while (start < messages.length - 1 && messages[start].role !== "user") start++;
  return messages.slice(start);
}

export function friendlyError(e: unknown): string {
  const msg = String((e as Error)?.message ?? e);
  if (/429|rate.?limit|concurrent input tokens/i.test(msg) || (e as { statusCode?: number })?.statusCode === 429) {
    return "SubQ is busy (too many tokens in flight on this key). Try again in a minute.";
  }
  return "EU Cop could not answer (SubQ error). Try again.";
}

export async function handleChat(body: { messages: UIMessage[] }, ctx: ChatContext, signal?: AbortSignal): Promise<Response> {
  const pre = buildPrefix(ctx.corpus, ctx.pack, ctx.prompts.version);
  const cacheKey = ctx.audit.cache_key ?? pre.cacheKey;
  const auditJson = JSON.stringify({ profile: ctx.audit.profile, findings: ctx.audit.findings.map((f) => ({ ...f, chain: { ...f.chain, provisions: f.chain.provisions.map((p) => ({ ...p, quote: p.quote.slice(0, 300) })) } })) });
  const context: ModelMessage[] = [
    { role: "user", content: pre.prefix },
    { role: "user", content: ctx.prompts.render("chat", { today: ctx.today ?? new Date().toISOString().slice(0, 10), audit_json: auditJson }) },
  ];
  const trace = startTrace(ctx.db, { name: "chat", kind: "chat", audit_id: ctx.audit.id, metadata: { cache_key: cacheKey, est_tokens: pre.estTokens, turns: body.messages.length } });
  const gen = startObservation(ctx.db, trace.id, { type: "generation", name: "chat", input: { last: body.messages.at(-1) } });
  const t0 = Date.now();
  const history = await convertToModelMessages(trimHistory(body.messages));
  let ended = false;
  const finish = (e: Parameters<typeof endObservation>[2]) => {
    if (ended) return;
    ended = true;
    endObservation(ctx.db, gen.id, e);
    endTrace(ctx.db, trace.id);
  };
  // a client that disconnects mid-answer must still close the trace
  signal?.addEventListener("abort", () => finish({ level: "error", status_message: "client disconnected", latency_ms: Date.now() - t0 }), { once: true });

  const stream = createUIMessageStream({
    execute: ({ writer }) => {
      const result = streamText({
        model: ctx.gateway.chatModel(cacheKey, pre.estTokens),
        instructions: pre.system,
        messages: [...context, ...history],
        tools: chatTools(ctx, writer),
        stopWhen: isStepCount(6),
        providerOptions: { subquadratic: { reasoningEffort: "low" } },
        maxRetries: 0,
        abortSignal: signal,
        onEnd: (e) => finish({
          output: { text: e.text?.slice(0, 4000) }, usage: toTokenUsage(e.totalUsage as never), model: ctx.gateway.modelId,
          prompt_version: ctx.prompts.version, latency_ms: Date.now() - t0,
        }),
      });
      writer.merge(toUIMessageStream({ stream: result.stream, onError: friendlyError }));
    },
    onError: (e) => {
      finish({ level: "error", status_message: String((e as Error)?.message ?? e), latency_ms: Date.now() - t0 });
      return friendlyError(e);
    },
  });
  return createUIMessageStreamResponse({ stream });
}

// RAG baseline: the same model (Savant), prompts, schemas, verification and repair as the auditor, but the context is
// top-k BM25 excerpts (≈100k tokens of code + ≈100k of law) instead of the whole repo and the whole corpus.
import { createHash } from "node:crypto";
import { z } from "zod";
import type { Db } from "../store/db.ts";
import type { Corpus } from "../corpus/load.ts";
import type { Pack } from "../pack/pack.ts";
import type { Gateway } from "../subq/gateway.ts";
import { loadPrompts, type Prompts } from "../audit/prompts.ts";
import { runAudit, type AuditResult } from "../audit/pipeline.ts";
import { systemPrompt } from "../prompt/build.ts";
import { estimateTokens } from "../prompt/tokens.ts";
import { startTrace } from "../store/traces.ts";
import { BM25, type Chunk } from "./bm25.ts";
import { chunkPack, chunkCorpus } from "./chunk.ts";

const COVERAGE_QUERIES = [
  "locale language translation country", "currency price EUR VAT", "signup age consent birth date", "terms governing law jurisdiction",
  "privacy policy personal data", "AI model score ranking candidate", "subscription payment cancel renewal", "cookie consent analytics tracking",
  "company employer invoice VAT number", "retention delete data", "chatbot assistant", "national identification number phone",
];

function select(index: BM25, queries: string[], perQuery: number, budget: number): Chunk[] {
  const ranked = queries.map((q) => index.search(q, perQuery));
  const picked = new Map<string, Chunk>();
  let used = 0;
  for (let r = 0; r < perQuery; r++) {
    for (const list of ranked) {
      const c = list[r];
      if (!c || picked.has(c.id)) continue;
      if (used + c.tokens > budget) continue;
      picked.set(c.id, c);
      used += c.tokens;
    }
  }
  return [...picked.values()];
}

export async function runRagAudit(o: {
  gateway: Gateway; db: Db; corpus: Corpus; pack: Pack; prompts?: Prompts; trace_id?: string; k?: number;
  codeBudget?: number; lawBudget?: number; onEvent?: Parameters<typeof runAudit>[0]["onEvent"]; auditId?: string;
}): Promise<AuditResult> {
  const prompts = o.prompts ?? loadPrompts();
  const k = o.k ?? 40;
  const trace_id = o.trace_id ?? startTrace(o.db, { name: `rag ${o.pack.root.split("/").pop()}`, kind: "audit", audit_id: o.auditId ?? null, metadata: { target: "rag", mode: "rag" } }).id;
  const fileList = o.pack.files.map((f) => `${f.path} (${f.lines.length} lines)`).join("\n");
  const q = await o.gateway.structured({
    schema: z.object({ queries: z.array(z.string()) }),
    system: "You plan retrieval for an EU compliance audit of a code repository. You only see file paths.",
    prefix: `<FILES>\n${fileList}\n</FILES>`,
    task: "Write up to 30 short keyword search queries (any language: EN, NL, BG, DE, FR) to retrieve (a) the code that determines target countries, business model, minors, AI features and personal-data flows, and (b) the EU and national law provisions most likely to apply. Return {queries}.",
    cacheKey: createHash("sha256").update(`rag-q|${o.pack.hash}`).digest("hex").slice(0, 32), trace_id, name: "rag-queries", effort: "low",
    estTokens: estimateTokens(fileList, "code"), promptVersion: prompts.version,
  });
  const queries = [...COVERAGE_QUERIES, ...q.object.queries.slice(0, 30)];
  const code = select(new BM25(chunkPack(o.pack)), queries, k, o.codeBudget ?? 100_000);
  const law = select(new BM25(chunkCorpus(o.corpus)), queries, k, o.lawBudget ?? 100_000);
  const prefix =
    `<LAW excerpts="${law.length}" corpus_version="${o.corpus.version}">\n${law.map((c) => c.text).join("\n")}\n</LAW>\n\n` +
    `<REPO excerpts="${code.length}" hash="${o.pack.hash}">\n${code.map((c) => c.text).join("\n")}\n</REPO>`;
  const system = `${systemPrompt()}\n\nNote: in this run <LAW> and <REPO> contain retrieved excerpts only, not the full texts.`;
  const estTokens = estimateTokens(system, "en") + code.reduce((s, c) => s + c.tokens, 0) + law.reduce((s, c) => s + c.tokens, 0);
  const cacheKey = createHash("sha256").update(`rag|${o.corpus.version}|${o.pack.hash}|${prompts.version}|${queries.join("|")}`).digest("hex").slice(0, 32);
  return runAudit({
    gateway: o.gateway, db: o.db, corpus: o.corpus, pack: o.pack, prompts, trace_id, onEvent: o.onEvent,
    prefixOverride: { system, prefix, cacheKey, estTokens, codeTokens: code.reduce((s, c) => s + c.tokens, 0) },
  });
}

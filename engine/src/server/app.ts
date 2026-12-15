// EU Cop HTTP API (contract: docs/superpowers/specs/2026-12-14-eu-cop-backend-design.md, types in src/contract.ts).
import { Hono } from "hono";
import { cors } from "hono/cors";
import { streamSSE } from "hono/streaming";
import { resolve, sep, basename } from "node:path";
import { existsSync, statSync } from "node:fs";
import type { Db } from "../store/db.ts";
import { createAudit, getAudit, listAudits, addRevision, listRevisions } from "../store/audits.ts";
import type { Corpus } from "../corpus/load.ts";
import { getLaw } from "../corpus/load.ts";
import { findArticle } from "../corpus/articles.ts";
import { packRepo, readLines, type Pack } from "../pack/pack.ts";
import type { AuditRunner } from "./jobs.ts";
import type { AuditEvent } from "../audit/pipeline.ts";
import { AuditSource, DISCLAIMER, Override, type AuditRecord } from "../contract.ts";
import { toSarif } from "../emit/sarif.ts";
import { toMarkdown } from "../emit/markdown.ts";
import { toVault } from "../emit/vault.ts";
import { toCanvas } from "../emit/canvas.ts";
import type { AuditOutput } from "../emit/types.ts";
import { z } from "zod";
import { saveFindingReview, listFindingReviews } from "../store/reviews.ts";
import { listTraces, addScore } from "../store/traces.ts";
import { fingerprint } from "../emit/review.ts";

export interface AppDeps {
  db: Db;
  corpus: Corpus;
  runner: AuditRunner;
  allowedRoots: string[];
  webOrigin: string;
  modelId?: string;
  /** Resolves an audit's source to a local directory (git sources are cloned by the job). */
  sourceDir?: (a: AuditRecord) => string;
  /** Lets later modules (chat, eval) add routes. */
  extend?: (app: Hono) => void;
}

export function isUnder(path: string, roots: string[]): boolean {
  const p = resolve(path);
  return roots.some((r) => p === resolve(r) || p.startsWith(resolve(r) + sep));
}

const output = (a: AuditRecord, modelId?: string): AuditOutput => ({
  profile: a.profile, findings: a.findings,
  meta: { repo: basename(a.source.value), corpus_version: a.corpus_version, prompt_version: a.prompt_version, model: modelId, cache_key: a.cache_key, usage: a.usage },
});

export function createApp(d: AppDeps): Hono {
  const app = new Hono();
  app.use("/api/*", cors({ origin: d.webOrigin, allowMethods: ["GET", "POST", "PATCH", "OPTIONS"], allowHeaders: ["content-type"] }));
  app.onError((e, c) => c.json({ error: e.message }, 500));
  // Only JSON bodies may change state: blocks no-preflight cross-site form/text POSTs from other websites.
  app.use("/api/*", async (c, next) => {
    if (["POST", "PATCH", "PUT", "DELETE"].includes(c.req.method) && !(c.req.header("content-type") ?? "").toLowerCase().startsWith("application/json")) {
      return c.json({ error: "content-type must be application/json" }, 415);
    }
    await next();
  });

  const packs = new Map<string, Pack>();
  const sourceDir = d.sourceDir ?? ((a: AuditRecord) => resolve(a.source.value));
  const packFor = (a: AuditRecord): Pack | null => {
    const hit = packs.get(a.id);
    if (hit) return hit;
    const dir = sourceDir(a);
    if (!existsSync(dir)) return null;
    const p = packRepo(dir, { exclude: a.source.exclude });
    packs.set(a.id, p);
    return p;
  };

  app.get("/api/health", (c) =>
    c.json({ ok: true, model: d.modelId ?? "subq-savant-1.4", corpus_version: d.corpus.version, laws: d.corpus.laws.length, disclaimer: DISCLAIMER }));

  app.post("/api/audits", async (c) => {
    const body = z.object({ source: AuditSource, options: z.object({ target: z.enum(["auditor", "rag"]).default("auditor"), exclude: z.array(z.string()).max(50).optional() }).optional() })
      .safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json({ error: "body must be {source:{kind:'path'|'git', value}, options?:{target:'auditor'|'rag'}}" }, 400);
    const source = body.data.source;
    if (source.kind === "path") {
      const abs = resolve(source.value);
      if (!isUnder(abs, d.allowedRoots) || !existsSync(abs) || !statSync(abs).isDirectory()) {
        return c.json({ error: `path must be an existing directory under: ${d.allowedRoots.join(", ")}` }, 400);
      }
      source.value = abs;
    } else if (!/^https:\/\/[\w.-]+\/[\w.\-/]+$/.test(source.value)) {
      return c.json({ error: "git source must be an https URL" }, 400);
    }
    if (body.data.options?.exclude?.length) source.exclude = body.data.options.exclude;
    const a = createAudit(d.db, source, body.data.options?.target ?? "auditor");
    d.runner.enqueue(a.id);
    return c.json({ audit_id: a.id }, 201);
  });

  app.get("/api/audits", (c) => c.json(listAudits(d.db)));

  app.get("/api/audits/:id", (c) => {
    const a = getAudit(d.db, c.req.param("id"));
    return a ? c.json(a) : c.json({ error: "not found" }, 404);
  });

  app.get("/api/audits/:id/revisions", (c) => c.json(listRevisions(d.db, c.req.param("id"))));

  // Human review inside an audit: ✓ right / ✗ wrong / unsure per finding (feeds the eval as human scores).
  app.post("/api/audits/:id/findings/:findingId/review", async (c) => {
    const a = getAudit(d.db, c.req.param("id"));
    if (!a) return c.json({ error: "not found" }, 404);
    const f = a.findings.find((x) => x.id === c.req.param("findingId"));
    if (!f) return c.json({ error: "no such finding in this audit" }, 404);
    const body = z.object({ verdict: z.enum(["right", "wrong", "unsure"]), note: z.string().max(2000).nullable().optional() }).safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json({ error: "body must be {verdict:'right'|'wrong'|'unsure', note?: string|null}" }, 400);
    const r = saveFindingReview(d.db, { audit_id: a.id, finding_id: f.id, fingerprint: fingerprint(f), verdict: body.data.verdict, note: body.data.note ?? null });
    const trace = listTraces(d.db, { audit_id: a.id, kind: "audit", limit: 1 })[0];
    if (trace) addScore(d.db, { trace_id: trace.id, finding_id: f.id, name: "human.verdict", value: r.verdict, data_type: "categorical", source: "human", comment: r.note });
    return c.json(r, 201);
  });
  app.get("/api/audits/:id/reviews", (c) => c.json(listFindingReviews(d.db, c.req.param("id"))));

  app.get("/api/audits/:id/events", (c) => {
    const id = c.req.param("id");
    if (!getAudit(d.db, id)) return c.json({ error: "not found" }, 404);
    return streamSSE(c, async (s) => {
      let resolveDone!: () => void;
      const done = new Promise<void>((r) => (resolveDone = r));
      const send = async (e: AuditEvent) => {
        await s.writeSSE({ event: e.type, data: JSON.stringify(e) });
        if ((e.type === "stage" && e.stage === "done") || e.type === "error") resolveDone();
      };
      for (const e of d.runner.history(id)) await send(e);
      const audit = getAudit(d.db, id)!;
      if (d.runner.isFinished(id) || (!d.runner.history(id).length && (audit.status === "done" || audit.status === "error"))) {
        if (!d.runner.history(id).length) await send(audit.status === "done" ? { type: "stage", stage: "done" } : { type: "error", message: audit.error ?? "error" });
        return;
      }
      const unsub = d.runner.subscribe(id, (e) => void send(e));
      s.onAbort(() => { unsub(); resolveDone(); });
      await done;
      unsub();
    });
  });

  app.patch("/api/audits/:id/profile", async (c) => {
    const id = c.req.param("id");
    const a = getAudit(d.db, id);
    if (!a) return c.json({ error: "not found" }, 404);
    if (a.status !== "done" && a.status !== "error") return c.json({ error: `audit is ${a.status}; wait until it is done before changing the profile` }, 409);
    const body = z.object({ overrides: z.array(Override), replace: z.boolean().optional() }).safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json({ error: "body must be {overrides:[{field,value,note}], replace?: boolean}" }, 400);
    // merge by field (new wins) so two approved cards never undo each other; replace:true sets the list as given
    const merged = body.data.replace
      ? body.data.overrides
      : [...a.overrides.filter((o) => !body.data.overrides.some((n) => n.field === o.field)), ...body.data.overrides];
    const baseProfile = a.profile;
    const updated = addRevision(d.db, id, { profile: a.profile, findings: [], overrides: merged });
    d.runner.enqueue(id, { overrides: merged, baseProfile });
    return c.json(updated);
  });

  app.get("/api/audits/:id/export/:file", (c) => {
    const a = getAudit(d.db, c.req.param("id"));
    if (!a) return c.json({ error: "not found" }, 404);
    const out = output(a, d.modelId);
    const name = `eu-cop-${basename(a.source.value)}`;
    switch (c.req.param("file")) {
      case "vault.zip":
        return c.body(toVault(out) as unknown as ArrayBuffer, 200, { "content-type": "application/zip", "content-disposition": `attachment; filename="${name}-vault.zip"` });
      case "results.sarif":
        return c.body(JSON.stringify(toSarif(out), null, 2), 200, { "content-type": "application/sarif+json", "content-disposition": `attachment; filename="${name}.sarif"` });
      case "summary.md":
        return c.body(toMarkdown(out), 200, { "content-type": "text/markdown; charset=utf-8", "content-disposition": `attachment; filename="${name}.md"` });
      case "audit.canvas":
        return c.body(JSON.stringify(toCanvas(out), null, 2), 200, { "content-type": "application/json", "content-disposition": `attachment; filename="${name}.canvas"` });
      case "findings.json":
        return c.json({ ...out, disclaimer: DISCLAIMER });
      default:
        return c.json({ error: "unknown export" }, 404);
    }
  });

  app.get("/api/files/:id", (c) => {
    const a = getAudit(d.db, c.req.param("id"));
    if (!a) return c.json({ error: "not found" }, 404);
    const pack = packFor(a);
    const path = c.req.query("path") ?? "";
    const start = Number(c.req.query("start") ?? 1);
    const end = Number(c.req.query("end") ?? start);
    const lines = pack ? readLines(pack, path, start, end) : null;
    if (!lines) return c.json({ error: "file or range not in the audited repo" }, 404);
    return c.json({ path, start, end, lines });
  });

  app.get("/api/corpus", (c) =>
    c.json(d.corpus.laws.map((l) => ({
      id: l.id, title: l.meta.title ?? l.id, title_en: l.meta.title_en ?? null, short_name: l.meta.short_name ?? null,
      jurisdiction: l.meta.jurisdiction, layer: l.meta.layer, status: l.meta.status, language: l.meta.language,
      version_date: l.meta.version_date ?? null, official_url: l.meta.official_url ?? null, license: l.meta.license ?? null,
      attribution: l.meta.attribution ?? null, excerpt: Boolean(l.meta.excerpt), articles: l.articles.size,
      approx_tokens: Number(l.meta.approx_tokens ?? Math.round(l.text.length / 4)),
    }))));

  app.get("/api/corpus/:law/:article", (c) => {
    const law = getLaw(d.corpus, c.req.param("law"));
    const hit = law ? findArticle(law, decodeURIComponent(c.req.param("article"))) : null;
    if (!law || !hit) return c.json({ error: "article not found" }, 404);
    return c.json({ law_id: law.id, status: law.meta.status, label: hit.label, text: hit.text, official_url: law.meta.official_url ?? null });
  });

  d.extend?.(app);
  return app;
}

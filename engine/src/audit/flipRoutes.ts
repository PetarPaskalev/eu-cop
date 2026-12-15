// POST /api/flip {base_audit_id, variant_audit_id} → 202 {flip_id}; GET /api/flip/:id → {status, result, diff, error}.
import type { Hono } from "hono";
import { z } from "zod";
import { existsSync } from "node:fs";
import { getAudit } from "../store/audits.ts";
import { packRepo } from "../pack/pack.ts";
import { explainFlip, type FlipExplanation } from "./flip.ts";
import type { ExtensionDeps } from "../server/extensions.ts";

interface FlipJob {
  id: string;
  base_audit_id: string;
  variant_audit_id: string;
  status: "running" | "done" | "error";
  result: FlipExplanation | null;
  diff: string | null;
  trace_id: string | null;
  est_tokens: number | null;
  error: string | null;
  created_at: string;
}

export function registerFlipRoutes(app: Hono, d: ExtensionDeps): void {
  const jobs = new Map<string, FlipJob>();
  app.post("/api/flip", async (c) => {
    const body = z.object({ base_audit_id: z.string(), variant_audit_id: z.string() }).safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json({ error: "body must be {base_audit_id, variant_audit_id}" }, 400);
    const a = getAudit(d.db, body.data.base_audit_id);
    const b = getAudit(d.db, body.data.variant_audit_id);
    if (!a || !b) return c.json({ error: "audit not found" }, 404);
    if (!a.profile || !b.profile) return c.json({ error: "both audits must have finished" }, 409);
    const dirA = d.sourceDir(a);
    const dirB = d.sourceDir(b);
    if (!existsSync(dirA) || !existsSync(dirB)) return c.json({ error: "an audited source is no longer available" }, 410);
    const job: FlipJob = { id: crypto.randomUUID(), base_audit_id: a.id, variant_audit_id: b.id, status: "running", result: null, diff: null, trace_id: null, est_tokens: null, error: null, created_at: new Date().toISOString() };
    jobs.set(job.id, job);
    void (async () => {
      try {
        const r = await explainFlip({
          gateway: d.gateway, db: d.db, corpus: d.corpus,
          basePack: packRepo(dirA, { exclude: a.source.exclude }), variantPack: packRepo(dirB, { exclude: b.source.exclude }),
          base: { profile: a.profile, findings: a.findings }, variant: { profile: b.profile, findings: b.findings },
        });
        Object.assign(job, { status: "done", result: r.explanation, diff: r.diff, trace_id: r.trace_id, est_tokens: r.estTokens });
      } catch (e) {
        Object.assign(job, { status: "error", error: String((e as Error).message ?? e) });
      }
    })();
    return c.json({ flip_id: job.id }, 202);
  });
  app.get("/api/flip/:id", (c) => {
    const j = jobs.get(c.req.param("id"));
    return j ? c.json(j) : c.json({ error: "not found" }, 404);
  });
}

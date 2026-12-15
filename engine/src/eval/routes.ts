// Eval API: datasets, experiments (start/list/get/compare), traces, annotation queue, judge↔human agreement.
import type { Hono } from "hono";
import { z } from "zod";
import { listTraces, getTrace } from "../store/traces.ts";
import { listDatasets, listExperiments, getExperiment, listAnnotationQueue, saveAnnotation } from "../store/eval.ts";
import { judgeHumanAgreement } from "./agreement.ts";
import { reviewStats } from "../store/reviews.ts";
import type { ExtensionDeps } from "../server/extensions.ts";

export function registerEvalRoutes(app: Hono, d: ExtensionDeps & { startExperiment?: (o: { dataset_id: string; target: "auditor" | "rag"; judge: string }) => void }): void {
  app.get("/api/eval/datasets", (c) => c.json(listDatasets(d.db)));
  app.get("/api/eval/experiments", (c) => c.json(listExperiments(d.db)));
  app.get("/api/eval/experiments/:id", (c) => {
    const e = getExperiment(d.db, c.req.param("id"));
    return e ? c.json(e) : c.json({ error: "not found" }, 404);
  });
  app.post("/api/eval/experiments", async (c) => {
    if (!d.startExperiment) return c.json({ error: "experiments can only be started from the engine server" }, 501);
    const body = z.object({ dataset_id: z.string(), target: z.enum(["auditor", "rag"]), judge: z.enum(["snap", "savant", "both", "none"]).default("snap") })
      .safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json({ error: "body must be {dataset_id, target:'auditor'|'rag', judge?}" }, 400);
    d.startExperiment(body.data);
    return c.json({ started: true, ...body.data }, 202);
  });
  app.get("/api/eval/compare", (c) => {
    const a = getExperiment(d.db, c.req.query("a") ?? "");
    const b = getExperiment(d.db, c.req.query("b") ?? "");
    if (!a || !b) return c.json({ error: "compare needs ?a=<experiment>&b=<experiment>" }, 400);
    const names = [...new Set([...Object.keys(a.aggregate), ...Object.keys(b.aggregate)])].sort();
    const metrics = names.map((name) => ({ name, a: a.aggregate[name] ?? null, b: b.aggregate[name] ?? null, delta: (b.aggregate[name] ?? 0) - (a.aggregate[name] ?? 0) }));
    const itemIds = [...new Set([...a.items, ...b.items].map((i) => i.item_id))];
    const items = itemIds.map((id) => ({ item_id: id, a: a.items.find((i) => i.item_id === id)?.scores ?? null, b: b.items.find((i) => i.item_id === id)?.scores ?? null }));
    return c.json({ a: { ...a, items: undefined }, b: { ...b, items: undefined }, metrics, items });
  });
  app.get("/api/eval/agreement", (c) => c.json({ ...judgeHumanAgreement(d.db, c.req.query("experiment_id")), audit_reviews: reviewStats(d.db) }));

  app.get("/api/traces", (c) => {
    const kind = c.req.query("kind") as "audit" | "chat" | "experiment_item" | "judge" | undefined;
    return c.json(listTraces(d.db, { audit_id: c.req.query("audit_id"), kind, limit: Number(c.req.query("limit") ?? 100) }));
  });
  app.get("/api/traces/:id", (c) => {
    const t = getTrace(d.db, c.req.param("id"));
    return t ? c.json(t) : c.json({ error: "not found" }, 404);
  });

  app.get("/api/annotations/queue", (c) =>
    c.json(listAnnotationQueue(d.db).map((q) => {
      const v = q.finding as { finding: unknown; judge: unknown; audit_id: string | null; variant?: string; expected?: unknown };
      return { id: q.id, audit_id: v.audit_id ?? null, experiment_id: q.experiment_id, trace_id: q.trace_id, variant: v.variant ?? null, finding: v.finding, judge: v.judge ?? null, expected: v.expected ?? null, created_at: q.created_at };
    })));
  app.post("/api/annotations", async (c) => {
    const body = z.object({ item_id: z.string(), agree: z.boolean().nullable(), rubric: z.record(z.string(), z.number()).nullable().optional(), comment: z.string().nullable().optional() })
      .safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json({ error: "body must be {item_id, agree: boolean|null, rubric?, comment?}" }, 400);
    const a = saveAnnotation(d.db, { queue_id: body.data.item_id, label: body.data.agree === null ? "unsure" : body.data.agree ? "agree" : "disagree", rubric: body.data.rubric ?? null, comment: body.data.comment ?? null });
    return c.json(a, 201);
  });
}

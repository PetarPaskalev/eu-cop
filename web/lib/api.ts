"use client";

import useSWR from "swr";

import { CHAT_LIVE, ENGINE_URL, USE_MOCKS, isLive } from "./config";
import type { AnnotationQueueItem, AuditRecord, AuditSource, DatasetItem, Experiment, FindingReview, Observation, Override, Score, Trace } from "./contract";
import {
  mockAnnotationQueue,
  mockAudits,
  mockDatasetItems,
  mockExperiments,
  mockObservations,
  mockScores,
  mockTraces,
} from "./mock-data";

async function engine<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${ENGINE_URL}${path}`, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
  });
  if (!res.ok) {
    // The engine answers errors as {error}; show that message when there is one.
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? `${init?.method ?? "GET"} ${path} returned ${res.status}`);
  }
  return res.json() as Promise<T>;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Mock responses mirror the engine's HTTP API (docs/superpowers/specs/2026-12-14-eu-cop-backend-design.md). */
async function mock(path: string): Promise<unknown> {
  await wait(250);
  const url = new URL(path, "http://mock");
  const p = url.pathname;
  if (p === "/api/audits") return mockAudits;
  const audit = p.match(/^\/api\/audits\/([^/]+)$/);
  if (audit) {
    const found = mockAudits.find((a) => a.id === audit[1]);
    if (!found) throw new Error(`No audit ${audit[1]}`);
    return found;
  }
  if (p === "/api/eval/experiments") return mockExperiments;
  const exp = p.match(/^\/api\/eval\/experiments\/([^/]+)$/);
  if (exp) {
    const found = mockExperiments.find((e) => e.id === exp[1]);
    if (!found) throw new Error(`No experiment ${exp[1]}`);
    return { ...found, items: [] };
  }
  if (p === "/api/eval/datasets") return [{ id: "hireflow", name: "HireFlow variants", items: mockDatasetItems }];
  if (p === "/api/traces") {
    const id = url.searchParams.get("audit_id");
    return id ? mockTraces.filter((t) => t.audit_id === id) : mockTraces;
  }
  const trace = p.match(/^\/api\/traces\/([^/]+)$/);
  if (trace) {
    const t = mockTraces.find((x) => x.id === trace[1]);
    if (!t) throw new Error(`No trace ${trace[1]}`);
    return {
      ...t,
      observations: mockObservations.filter((o) => o.trace_id === t.id),
      scores: mockScores.filter((s) => s.trace_id === t.id),
    };
  }
  if (/^\/api\/audits\/[^/]+\/reviews$/.test(p)) return [];
  if (p === "/api/annotations/queue") return mockAnnotationQueue;
  throw new Error(`No mock for ${path}`);
}

export const fetcher = <T,>(path: string) => (isLive(path) ? engine<T>(path) : (mock(path) as Promise<T>));

export function useAudits() {
  // Poll while any audit is running so the list's stage labels move.
  return useSWR<AuditRecord[]>("/api/audits", fetcher, {
    refreshInterval: (list) => (list?.some((a) => a.status !== "done" && a.status !== "error") ? 4000 : 0),
  });
}
export function useAudit(id: string) {
  return useSWR<AuditRecord>(`/api/audits/${id}`, fetcher);
}
export function useExperiments() {
  // Experiments run in the background on the engine; poll while one is running.
  return useSWR<Experiment[]>("/api/eval/experiments", fetcher, {
    refreshInterval: (list) => (list?.some((e) => e.status === "running") ? 5000 : 0),
  });
}
export type ExperimentItem = {
  id: string;
  item_id: string;
  trace_id: string | null;
  scores: Record<string, number>;
  /** The target's output; on a failed test case only `error` (e.g. a SubQ timeout), and scores are `{ error: 1 }`. */
  output?: { error?: string };
  created_at: string;
};

/** A test case that failed to run (SubQ error, timeout, output cut off): it has no scores and is left out of means. */
export const itemFailed = (i: ExperimentItem) => i.scores.error === 1 || Boolean(i.output?.error);
/** One experiment with its per-test-case scores. Polls while it runs, since items arrive one by one. */
export function useExperimentDetail(id: string | null | undefined) {
  return useSWR<Experiment & { items: ExperimentItem[] }>(id ? `/api/eval/experiments/${id}` : null, fetcher, {
    refreshInterval: (e) => (e?.status === "running" ? 10000 : 0),
  });
}
export function useDatasets() {
  return useSWR<{ id: string; name: string; items: DatasetItem[] }[]>("/api/eval/datasets", fetcher);
}
export function useTraces(auditId?: string) {
  return useSWR<Trace[]>(auditId ? `/api/traces?audit_id=${auditId}` : "/api/traces", fetcher);
}
/**
 * Size of the one SubQ Savant request (repo + law), from the audit's trace. usage.prompt_tokens can't be used
 * for this: it adds up every call (stage 1, stage 2, repair), so it can exceed the 4M window.
 */
export function useContextTokens(audit: AuditRecord) {
  const known = audit.context_tokens?.total;
  // Audits from before context_tokens existed: fall back to the audit trace's estimate.
  const { data } = useSWR<Trace[]>(
    !known && audit.status === "done" ? `/api/traces?audit_id=${audit.id}&kind=audit` : null,
    fetcher
  );
  const t = data?.find((x) => typeof x.metadata.est_tokens === "number");
  // Older RAG traces carry the estimate only on the stage 1 call itself.
  const { data: detail } = useSWR<Trace & { observations: Observation[] }>(
    !known && data && !t && data[0] ? `/api/traces/${data[0].id}` : null,
    fetcher
  );
  if (known) return known;
  if (t) return t.metadata.est_tokens as number;
  const est = detail?.observations
    .filter((o) => o.name === "stage1")
    .map((o) => (o.input as { est_tokens?: unknown } | null)?.est_tokens)
    .find((v): v is number => typeof v === "number");
  return est ?? null;
}

/**
 * Every SubQ call (generation) in an audit's own traces, oldest first, each with the name of the span it ran in.
 * This is where the per-call cache hits live: the audit record only has the sum.
 */
export function useAuditCalls(audit: AuditRecord) {
  return useSWR(audit.status === "done" ? ["audit-calls", audit.id, audit.revision] : null, async () => {
    const traces = await fetcher<Trace[]>(`/api/traces?audit_id=${audit.id}&kind=audit`);
    const details = await Promise.all(
      traces
        .filter((t) => t.kind === "audit")
        .map((t) => fetcher<Trace & { observations: Observation[] }>(`/api/traces/${t.id}`))
    );
    const all = details.flatMap((d) => d.observations);
    const spans = new Map(all.map((o) => [o.id, o.name]));
    return all
      .filter((o) => o.type === "generation" && o.usage)
      .map((o) => ({ ...o, span: (o.parent_id && spans.get(o.parent_id)) || null }))
      .sort((x, y) => x.started_at.localeCompare(y.started_at));
  });
}

export function useTrace(id: string) {
  return useSWR<Trace & { observations: Observation[]; scores: Score[] }>(`/api/traces/${id}`, fetcher);
}
export function useAnnotationQueue() {
  return useSWR<AnnotationQueueItem[]>("/api/annotations/queue", fetcher);
}

/** Your grade per finding (latest wins). Sample mode starts empty and keeps grades in memory only. */
export function useReviews(auditId: string) {
  return useSWR<FindingReview[]>(`/api/audits/${auditId}/reviews`, fetcher);
}

export type Verdict = FindingReview["verdict"];

/** Saves a grade; it also lands as a human.verdict score on the audit's trace. Returns null in sample mode. */
export async function reviewFinding(auditId: string, findingId: string, verdict: Verdict, note: string | null): Promise<FindingReview | null> {
  const path = `/api/audits/${auditId}/findings/${encodeURIComponent(findingId)}/review`;
  if (!isLive(path)) {
    await wait(200);
    return null;
  }
  return engine<FindingReview>(path, { method: "POST", body: JSON.stringify({ verdict, note }) });
}

/**
 * Returns the new revision (status queued), or null in sample mode. The engine merges overrides by field (new
 * wins); `replace` sets the exact list instead. It answers 409 while a revision is still running.
 */
export async function patchProfile(auditId: string, overrides: Override[], { replace = false } = {}): Promise<AuditRecord | null> {
  if (!isLive(`/api/audits/${auditId}/profile`)) {
    await wait(600);
    return null;
  }
  return engine<AuditRecord>(`/api/audits/${auditId}/profile`, {
    method: "PATCH",
    body: JSON.stringify({ overrides, ...(replace && { replace }) }),
  });
}

export async function startAudit(
  source: AuditSource,
  { target = "auditor", exclude = [] }: { target?: "auditor" | "rag"; exclude?: string[] } = {}
): Promise<{ audit_id: string }> {
  const options = { ...(target === "rag" && { target }), ...(exclude.length > 0 && { exclude }) };
  return engine<{ audit_id: string }>("/api/audits", {
    method: "POST",
    body: JSON.stringify({ source, ...(Object.keys(options).length > 0 && { options }) }),
  });
}

export function eventsUrl(auditId: string) {
  return isLive(`/api/audits/${auditId}/events`) ? `${ENGINE_URL}/api/audits/${auditId}/events` : null;
}

/** Runs in the background on the engine (202). With a real gateway this spends SubQ credit. */
export async function startExperiment(body: { dataset_id: string; target: "auditor" | "rag"; judge: "snap" | "savant" | "both" | "none" }) {
  return engine<unknown>("/api/eval/experiments", { method: "POST", body: JSON.stringify(body) });
}

/** Mirrors FlipExplanation in engine/src/audit/flip.ts (not in contract.ts yet). */
export type FlipExplanation = {
  changed_signals: { file: string; line: number; before: string; after: string; why_it_matters: string }[];
  profile_changes: { field: string; before: string; after: string; reasoning: string }[];
  findings_added: { title: string; provisions: string[]; why: string }[];
  findings_removed: { title: string; provisions: string[]; why: string }[];
  narrative: string;
};
export type FlipJob = {
  id: string;
  status: "running" | "done" | "error";
  result: FlipExplanation | null;
  diff: string | null;
  trace_id: string | null;
  est_tokens: number | null;
  error: string | null;
};

/** Savant reads the law plus BOTH repo versions in one request and explains why the legal picture changed. */
export async function startFlip(base_audit_id: string, variant_audit_id: string) {
  return engine<{ flip_id: string }>("/api/flip", { method: "POST", body: JSON.stringify({ base_audit_id, variant_audit_id }) });
}

export function useFlip(id: string | null) {
  return useSWR<FlipJob>(id ? `/api/flip/${id}` : null, (p: string) => engine<FlipJob>(p), {
    refreshInterval: (j) => (j?.status === "running" ? 3000 : 0),
  });
}

/** agree: null means unsure. */
export async function postAnnotation(body: { item_id: string; agree: boolean | null; rubric: Record<string, number>; comment: string }) {
  if (!isLive("/api/annotations")) {
    await wait(300);
    return { ok: true };
  }
  return engine("/api/annotations", { method: "POST", body: JSON.stringify(body) });
}

export type ExportFile = "vault.zip" | "audit.canvas" | "results.sarif" | "summary.md" | "findings.json";

export function exportUrl(auditId: string, file: ExportFile) {
  return `${ENGINE_URL}/api/audits/${auditId}/export/${file}`;
}

export function chatUrl(auditId: string) {
  return USE_MOCKS || !CHAT_LIVE ? "/api/mock/chat" : `${ENGINE_URL}/api/audits/${auditId}/chat`;
}

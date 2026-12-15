// Langfuse-style tracing, our own: traces → observations (span | generation) → scores.
import type { Db } from "./db.ts";
import { id, now, j, parse } from "./db.ts";
import type { Trace, Observation, Score } from "../contract.ts";

export interface TokenUsage {
  prompt_tokens: number;
  cached_tokens: number;
  completion_tokens: number;
  reasoning_tokens: number;
}

/** USD per 1M tokens (AI Gateway list price for subq-savant-1.4, research/02): uncached 0.10, cached 0.01, output 0.50. */
export function costUsd(u: TokenUsage): number {
  const uncached = Math.max(0, u.prompt_tokens - u.cached_tokens);
  return (uncached * 0.1 + u.cached_tokens * 0.01 + u.completion_tokens * 0.5) / 1e6;
}

type Row = Record<string, unknown>;

function toTrace(r: Row): Trace {
  return {
    id: String(r.id), name: String(r.name), kind: r.kind as Trace["kind"], audit_id: (r.audit_id as string) ?? null,
    metadata: parse(r.metadata, {}), created_at: String(r.created_at), ended_at: (r.ended_at as string) ?? null,
  };
}

function toObservation(r: Row): Observation {
  return {
    id: String(r.id), trace_id: String(r.trace_id), parent_id: (r.parent_id as string) ?? null,
    type: r.type as Observation["type"], name: String(r.name), input: parse(r.input, null), output: parse(r.output, null),
    usage: parse(r.usage, null), model: (r.model as string) ?? null, prompt_version: (r.prompt_version as string) ?? null,
    latency_ms: (r.latency_ms as number) ?? null, cost_usd: (r.cost_usd as number) ?? null,
    level: (r.level as Observation["level"]) ?? "default", status_message: (r.status_message as string) ?? null,
    started_at: String(r.started_at), ended_at: (r.ended_at as string) ?? null,
  };
}

function toScore(r: Row): Score {
  return {
    id: String(r.id), trace_id: String(r.trace_id), observation_id: (r.observation_id as string) ?? null,
    finding_id: (r.finding_id as string) ?? null, name: String(r.name), value: parse(r.value, 0),
    data_type: r.data_type as Score["data_type"], source: r.source as Score["source"],
    comment: (r.comment as string) ?? null, created_at: String(r.created_at),
  };
}

export function startTrace(
  db: Db,
  t: { name: string; kind: Trace["kind"]; audit_id?: string | null; metadata?: Record<string, unknown> },
): Trace {
  const row = { id: id(), name: t.name, kind: t.kind, audit_id: t.audit_id ?? null, metadata: j(t.metadata ?? {}), created_at: now() };
  db.prepare("insert into traces (id,name,kind,audit_id,metadata,created_at) values (?,?,?,?,?,?)")
    .run(row.id, row.name, row.kind, row.audit_id, row.metadata, row.created_at);
  return toTrace(row);
}

export function endTrace(db: Db, trace_id: string, metadata?: Record<string, unknown>): void {
  if (metadata) db.prepare("update traces set ended_at=?, metadata=? where id=?").run(now(), j(metadata), trace_id);
  else db.prepare("update traces set ended_at=? where id=?").run(now(), trace_id);
}

export function startObservation(
  db: Db,
  trace_id: string,
  o: { type: Observation["type"]; name: string; parent_id?: string | null; input?: unknown },
): Observation {
  const row = { id: id(), trace_id, parent_id: o.parent_id ?? null, type: o.type, name: o.name, input: j(o.input), started_at: now() };
  db.prepare("insert into observations (id,trace_id,parent_id,type,name,input,started_at) values (?,?,?,?,?,?,?)")
    .run(row.id, row.trace_id, row.parent_id, row.type, row.name, row.input, row.started_at);
  return toObservation(row);
}

export function endObservation(
  db: Db,
  obs_id: string,
  e: {
    output?: unknown; usage?: TokenUsage; model?: string; prompt_version?: string; latency_ms?: number;
    cost_usd?: number; level?: "default" | "error"; status_message?: string;
  },
): void {
  const cost = e.cost_usd ?? (e.usage ? costUsd(e.usage) : null);
  db.prepare(
    "update observations set output=?, usage=?, model=?, prompt_version=?, latency_ms=?, cost_usd=?, level=?, status_message=?, ended_at=? where id=?",
  ).run(
    j(e.output), j(e.usage), e.model ?? null, e.prompt_version ?? null, e.latency_ms ?? null, cost,
    e.level ?? "default", e.status_message ?? null, now(), obs_id,
  );
}

export function addScore(
  db: Db,
  s: {
    trace_id: string; observation_id?: string | null; finding_id?: string | null; name: string;
    value: number | string | boolean; data_type: Score["data_type"]; source: Score["source"]; comment?: string | null;
  },
): Score {
  const row = {
    id: id(), trace_id: s.trace_id, observation_id: s.observation_id ?? null, finding_id: s.finding_id ?? null,
    name: s.name, value: JSON.stringify(s.value), data_type: s.data_type, source: s.source, comment: s.comment ?? null, created_at: now(),
  };
  db.prepare(
    "insert into scores (id,trace_id,observation_id,finding_id,name,value,data_type,source,comment,created_at) values (?,?,?,?,?,?,?,?,?,?)",
  ).run(row.id, row.trace_id, row.observation_id, row.finding_id, row.name, row.value, row.data_type, row.source, row.comment, row.created_at);
  return toScore(row);
}

export type TraceWithDetails = Trace & { observations: Observation[]; scores: Score[] };

export function getTrace(db: Db, trace_id: string): TraceWithDetails | null {
  const t = db.prepare("select * from traces where id=?").get(trace_id) as Row | undefined;
  if (!t) return null;
  const observations = (db.prepare("select * from observations where trace_id=? order by started_at").all(trace_id) as Row[]).map(toObservation);
  const scores = (db.prepare("select * from scores where trace_id=? order by created_at").all(trace_id) as Row[]).map(toScore);
  return { ...toTrace(t), observations, scores };
}

export function listTraces(db: Db, f: { audit_id?: string; kind?: Trace["kind"]; limit?: number } = {}): Trace[] {
  const where: string[] = [];
  const args: string[] = [];
  if (f.audit_id) { where.push("audit_id=?"); args.push(f.audit_id); }
  if (f.kind) { where.push("kind=?"); args.push(f.kind); }
  const sql = `select * from traces ${where.length ? "where " + where.join(" and ") : ""} order by created_at desc limit ${Math.min(f.limit ?? 100, 1000)}`;
  return (db.prepare(sql).all(...args) as Row[]).map(toTrace);
}

/** Totals over a trace's generations, for the UI and the audit record. */
export function traceUsage(db: Db, trace_id: string): TokenUsage & { latency_ms: number; cost_usd: number } {
  const gens = (db.prepare("select usage, latency_ms, cost_usd from observations where trace_id=? and type='generation'").all(trace_id) as Row[]);
  const total = { prompt_tokens: 0, cached_tokens: 0, completion_tokens: 0, reasoning_tokens: 0, latency_ms: 0, cost_usd: 0 };
  for (const g of gens) {
    const u = parse<TokenUsage | null>(g.usage, null);
    if (u) {
      total.prompt_tokens += u.prompt_tokens; total.cached_tokens += u.cached_tokens;
      total.completion_tokens += u.completion_tokens; total.reasoning_tokens += u.reasoning_tokens;
    }
    total.latency_ms += Number(g.latency_ms ?? 0);
    total.cost_usd += Number(g.cost_usd ?? 0);
  }
  return total;
}

/** Merge keys into a trace's metadata (existing keys are kept unless overwritten). */
export function mergeTraceMetadata(db: Db, trace_id: string, patch: Record<string, unknown>): void {
  const row = db.prepare("select metadata from traces where id=?").get(trace_id) as { metadata?: string } | undefined;
  if (!row) return;
  db.prepare("update traces set metadata=? where id=?").run(JSON.stringify({ ...parse<Record<string, unknown>>(row.metadata, {}), ...patch }), trace_id);
}

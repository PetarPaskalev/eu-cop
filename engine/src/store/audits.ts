import type { Db } from "./db.ts";
import { id, now, j, parse } from "./db.ts";
import { DISCLAIMER, type AuditRecord, type AuditSource, type ApplicabilityProfile, type Finding, type Override, type Usage } from "../contract.ts";

const ZERO_USAGE: Usage = { prompt_tokens: 0, cached_tokens: 0, completion_tokens: 0, reasoning_tokens: 0, latency_ms: 0, cost_usd: 0 };

type Row = Record<string, unknown>;

function toAudit(r: Row): AuditRecord {
  return {
    id: String(r.id), revision: Number(r.revision), status: r.status as AuditRecord["status"], stage: String(r.stage),
    source: parse(r.source, { kind: "path", value: "" }), target: r.target === "rag" ? "rag" : "auditor", profile: parse(r.profile, null), findings: parse(r.findings, []),
    overrides: parse(r.overrides, []), usage: parse(r.usage, ZERO_USAGE), context_tokens: parse(r.context_tokens, null), corpus_version: (r.corpus_version as string) ?? null,
    prompt_version: (r.prompt_version as string) ?? null, cache_key: (r.cache_key as string) ?? null,
    error: (r.error as string) ?? null, created_at: String(r.created_at), updated_at: String(r.updated_at), disclaimer: DISCLAIMER,
  };
}

export function createAudit(db: Db, source: AuditSource, target: AuditRecord["target"] = "auditor"): AuditRecord {
  const t = now();
  const row = { id: id(), revision: 1, status: "queued", stage: "queued", source: j(source), usage: j(ZERO_USAGE), created_at: t, updated_at: t };
  db.prepare("insert into audits (id,revision,status,stage,source,usage,created_at,updated_at,target) values (?,?,?,?,?,?,?,?,?)")
    .run(row.id, row.revision, row.status, row.stage, row.source, row.usage, row.created_at, row.updated_at, target);
  return getAudit(db, row.id)!;
}

export function getAudit(db: Db, audit_id: string): AuditRecord | null {
  const r = db.prepare("select * from audits where id=?").get(audit_id) as Row | undefined;
  return r ? toAudit(r) : null;
}

export function listAudits(db: Db, limit = 50): AuditRecord[] {
  return (db.prepare("select * from audits order by created_at desc limit ?").all(limit) as Row[]).map(toAudit);
}

export type AuditPatch = Partial<Pick<AuditRecord,
  "status" | "stage" | "profile" | "findings" | "overrides" | "usage" | "context_tokens" | "corpus_version" | "prompt_version" | "cache_key" | "error">>;

const JSON_COLS = new Set(["profile", "findings", "overrides", "usage", "context_tokens"]);

export function updateAudit(db: Db, audit_id: string, patch: AuditPatch): void {
  const keys = Object.keys(patch) as Array<keyof AuditPatch>;
  if (!keys.length) return;
  const sets = keys.map((k) => `${k}=?`).join(", ");
  const vals = keys.map((k) => (JSON_COLS.has(k) ? j(patch[k]) : ((patch[k] as string | null) ?? null)));
  db.prepare(`update audits set ${sets}, updated_at=? where id=?`).run(...vals, now(), audit_id);
}

/** Snapshot the current result as a revision, then start a new revision with the given overrides. */
export function addRevision(
  db: Db,
  audit_id: string,
  r: { profile: ApplicabilityProfile | null; findings: Finding[]; overrides: Override[] },
): AuditRecord {
  const cur = getAudit(db, audit_id);
  if (!cur) throw new Error(`no audit ${audit_id}`);
  db.prepare("insert or replace into audit_revisions (audit_id,revision,profile,findings,overrides,created_at) values (?,?,?,?,?,?)")
    .run(audit_id, cur.revision, j(cur.profile), j(cur.findings), j(cur.overrides), now());
  db.prepare("update audits set revision=revision+1, overrides=?, profile=?, findings=?, status='queued', stage='queued', error=null, updated_at=? where id=?")
    .run(j(r.overrides), j(r.profile), j(r.findings), now(), audit_id);
  return getAudit(db, audit_id)!;
}

export function listRevisions(db: Db, audit_id: string): Array<{ revision: number; profile: unknown; findings: Finding[]; overrides: Override[]; created_at: string }> {
  return (db.prepare("select * from audit_revisions where audit_id=? order by revision").all(audit_id) as Row[]).map((r) => ({
    revision: Number(r.revision), profile: parse(r.profile, null), findings: parse(r.findings, []),
    overrides: parse(r.overrides, []), created_at: String(r.created_at),
  }));
}

// Human grades on findings inside ordinary audits (✓ right / ✗ wrong / unsure). Stored per audit + finding, with the
// finding's stable fingerprint so grades survive renumbering across revisions; mirrored as human scores on traces.
import type { Db } from "./db.ts";
import { id, now } from "./db.ts";

export type Verdict = "right" | "wrong" | "unsure";
export interface FindingReview {
  finding_id: string;
  fingerprint: string;
  verdict: Verdict;
  note: string | null;
  created_at: string;
}

export function saveFindingReview(db: Db, r: { audit_id: string; finding_id: string; fingerprint: string; verdict: Verdict; note: string | null }): FindingReview {
  const row = { id: id(), ...r, created_at: now() };
  db.prepare("insert into finding_reviews (id,audit_id,finding_id,fingerprint,verdict,note,created_at) values (?,?,?,?,?,?,?)")
    .run(row.id, row.audit_id, row.finding_id, row.fingerprint, row.verdict, row.note, row.created_at);
  return { finding_id: row.finding_id, fingerprint: row.fingerprint, verdict: row.verdict, note: row.note, created_at: row.created_at };
}

/** Latest grade per finding of one audit. */
export function listFindingReviews(db: Db, audit_id: string): FindingReview[] {
  const rows = db.prepare("select finding_id, fingerprint, verdict, note, created_at from finding_reviews where audit_id=? order by created_at, rowid").all(audit_id) as unknown as FindingReview[];
  const latest = new Map<string, FindingReview>();
  for (const r of rows) latest.set(r.finding_id, r);
  return [...latest.values()];
}

/** Across all audits (latest grade per audit+finding): human-verified precision = right / (right + wrong). */
export function reviewStats(db: Db): { n: number; right: number; wrong: number; unsure: number; precision: number } {
  const rows = db.prepare("select audit_id, finding_id, verdict from finding_reviews order by created_at, rowid").all() as Array<{ audit_id: string; finding_id: string; verdict: Verdict }>;
  const latest = new Map<string, Verdict>();
  for (const r of rows) latest.set(`${r.audit_id}|${r.finding_id}`, r.verdict);
  const v = [...latest.values()];
  const right = v.filter((x) => x === "right").length;
  const wrong = v.filter((x) => x === "wrong").length;
  return { n: v.length, right, wrong, unsure: v.length - right - wrong, precision: right + wrong ? right / (right + wrong) : 0 };
}

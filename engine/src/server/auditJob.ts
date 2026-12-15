// The job the server's runner executes: resolve the source (local path or shallow git clone), pack it, run the
// two-stage audit with live events, and persist the result on the audit record.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import type { Db } from "../store/db.ts";
import { getAudit, updateAudit } from "../store/audits.ts";
import type { Corpus } from "../corpus/load.ts";
import { packRepo } from "../pack/pack.ts";
import { runAudit } from "../audit/pipeline.ts";
import { runRagAudit } from "../rag/baseline.ts";
import { loadPrompts } from "../audit/prompts.ts";
import type { Gateway } from "../subq/gateway.ts";
import type { JobFn } from "./jobs.ts";
import type { AuditRecord } from "../contract.ts";
import { ENGINE_ROOT } from "../env.ts";

export const REPOS_DIR = resolve(ENGINE_ROOT, "data/repos");

export function sourceDir(a: AuditRecord): string {
  return a.source.kind === "path" ? a.source.value : resolve(REPOS_DIR, a.id);
}

function ensureSource(a: AuditRecord): string {
  const dir = sourceDir(a);
  if (a.source.kind === "git" && !existsSync(dir)) {
    mkdirSync(REPOS_DIR, { recursive: true });
    // no symlinks (they could point at host files), no credential helpers or terminal prompts (public https only)
    const r = spawnSync("git", ["-c", "core.symlinks=false", "-c", "credential.helper=", "clone", "--depth", "1", "--", a.source.value, dir], {
      encoding: "utf8", timeout: 120_000, env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GIT_ASKPASS: "" },
    });
    if (r.status !== 0) throw new Error(`git clone failed: ${r.stderr.trim()}`);
  }
  return dir;
}

export function createAuditJob(deps: { db: Db; corpus: Corpus; gateway: Gateway }): JobFn {
  return async (audit_id, job, emit) => {
    const a = getAudit(deps.db, audit_id);
    if (!a) throw new Error(`no audit ${audit_id}`);
    const prompts = loadPrompts();
    try {
      const pack = packRepo(ensureSource(a), { exclude: a.source.exclude });
      updateAudit(deps.db, audit_id, { status: job.baseProfile ? "stage2" : "stage1", stage: "pack", corpus_version: deps.corpus.version, prompt_version: prompts.version });
      const onEvent = (e: Parameters<NonNullable<Parameters<typeof runAudit>[0]["onEvent"]>>[0]) => {
          if (e.type === "stage" && e.stage === "pack" && e.tokens) {
            updateAudit(deps.db, audit_id, { context_tokens: { code: e.tokens.code, law: e.tokens.law, total: e.tokens.code + e.tokens.law } });
          }
          if (e.type === "stage") {
            const status = e.stage === "stage2" || e.stage === "verify2" ? "stage2" : e.stage === "done" ? undefined : e.stage === "pack" ? undefined : "stage1";
            updateAudit(deps.db, audit_id, status ? { stage: e.stage, status } : { stage: e.stage });
          }
          if (e.type !== "stage" || e.stage !== "done") emit(e);
      };
      const res = a.target === "rag" && !job.baseProfile
        ? await runRagAudit({ gateway: deps.gateway, db: deps.db, corpus: deps.corpus, pack, prompts, onEvent, trace_id: undefined, auditId: audit_id })
        : await runAudit({ gateway: deps.gateway, db: deps.db, corpus: deps.corpus, pack, prompts, audit_id, overrides: job.overrides, baseProfile: job.baseProfile ?? null, onEvent });
      updateAudit(deps.db, audit_id, {
        status: "done", stage: "done", profile: res.profile, findings: res.findings, usage: res.usage,
        cache_key: res.cacheKey, corpus_version: res.corpusVersion, prompt_version: res.promptVersion, error: null,
      });
      emit({ type: "stage", stage: "done" });
    } catch (e) {
      updateAudit(deps.db, audit_id, { status: "error", error: String((e as Error).message ?? e) });
      throw e;
    }
  };
}

/** Audits that were queued or running when the previous server process died can never finish: mark them. */
export function recoverStuckAudits(db: Db): number {
  const r = db.prepare("update audits set status='error', error='server restarted while this audit was running; re-run it', updated_at=? where status in ('queued','stage1','stage2')").run(new Date().toISOString());
  return Number(r.changes);
}

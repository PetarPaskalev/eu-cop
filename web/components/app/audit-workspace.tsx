"use client";

import { useState } from "react";
import { AlertTriangle, Check, ChevronDown, CircleHelp, Download, MessageSquare, X } from "lucide-react";
import { useSWRConfig } from "swr";

import { AuditProgress } from "@/components/app/audit-progress";
import { CachePanel } from "@/components/app/cache-panel";

import {
  Chip,
  CodeBlock,
  ErrorNote,
  LawQuote,
  Loading,
  More,
  PatchBlock,
  SeverityPill,
  askAgent,
  severityStyle,
} from "@/components/app/ui";
import { exportUrl, patchProfile, reviewFinding, useAudit, useContextTokens, useReviews, type Verdict } from "@/lib/api";
import { isLive } from "@/lib/config";
import type { ApplicabilityProfile, AuditRecord, Finding, FindingReview, Severity } from "@/lib/contract";
import { fmtMs, fmtTokens, fmtUsd, repoName } from "@/lib/format";
import { COUNTRY_NAMES } from "@/lib/laws";
import { cn } from "@/lib/utils";

export function AuditWorkspace({ id }: { id: string }) {
  const { data: audit, error, isLoading } = useAudit(id);
  if (error) return <ErrorNote error={error} />;
  if (isLoading || !audit) return <Loading />;
  return (
    <div className="@container flex min-h-full flex-col">
      <AuditHeader audit={audit} />
      {audit.status === "done" && audit.profile ? (
        <Workspace audit={audit} profile={audit.profile} />
      ) : audit.status === "error" ? (
        <p className="m-6 rounded-lg border border-violation/30 bg-violation/5 px-4 py-3 text-[0.9rem] text-violation">
          {audit.error ?? "The audit failed."} Run it again from the Audits page.
        </p>
      ) : (
        <AuditProgress key={`${audit.id}-${audit.revision}`} audit={audit} />
      )}
    </div>
  );
}

function AuditHeader({ audit }: { audit: AuditRecord }) {
  const u = audit.usage;
  const cachedShare = u.prompt_tokens ? u.cached_tokens / u.prompt_tokens : 0;
  const context = useContextTokens(audit);
  const [cacheOpen, setCacheOpen] = useState(false);
  return (
    <div className="border-b border-rule bg-surface px-6 py-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate font-mono text-[1rem] font-medium" title={audit.source.value}>{repoName(audit.source)}</h1>
          <p className="text-[0.78rem] text-quiet">{audit.disclaimer}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {context && <ContextMeter tokens={context} rag={audit.target === "rag"} split={audit.context_tokens} />}
          {audit.status === "done" && (
            <dl className="mr-2 flex items-center divide-x divide-rule text-[0.8rem]">
              <Stat label="Read" value={fmtTokens(u.prompt_tokens)} title="Prompt tokens across every SubQ call in this audit" />
              <div className="px-3">
                <dt className="text-quiet">Cached</dt>
                <dd>
                  <button
                    type="button"
                    onClick={() => setCacheOpen((o) => !o)}
                    aria-expanded={cacheOpen}
                    aria-controls="cache-panel"
                    title="Share of those tokens SubQ served from its cache. Show each call."
                    className="inline-flex items-center gap-0.5 font-medium text-eu hover:underline"
                  >
                    {Math.round(cachedShare * 100)}%
                    <ChevronDown className={cn("size-3.5 transition-transform", cacheOpen && "rotate-180")} aria-hidden />
                  </button>
                </dd>
              </div>
              <Stat label="Time" value={fmtMs(u.latency_ms)} />
              <Stat label="Cost" value={fmtUsd(u.cost_usd)} />
            </dl>
          )}
          {audit.target === "rag" && <Chip tone="draft">RAG baseline</Chip>}
          <Chip>Rev {audit.revision}</Chip>
          {audit.status === "done" && <ExportMenu auditId={audit.id} />}
        </div>
      </div>
      {cacheOpen && audit.status === "done" && (
        <div id="cache-panel" className="mt-3.5 border-t border-rule pt-4 pb-1">
          <CachePanel audit={audit} />
        </div>
      )}
    </div>
  );
}

const SAVANT_CONTEXT = 4_000_000;

/** How much of SubQ Savant's 4M-token window one request of this audit fills. */
function ContextMeter({ tokens, rag, split }: { tokens: number; rag: boolean; split?: { code: number; law: number } | null }) {
  const used = Math.min(tokens / SAVANT_CONTEXT, 1);
  // Code and law as two parts of the same request, when the engine reports the split.
  const parts = split && split.code + split.law > 0 && !rag
    ? [
        { key: "code", label: "code", n: split.code, cls: "bg-eu" },
        { key: "law", label: "law", n: split.law, cls: "bg-eu/45" },
      ]
    : null;
  return (
    <div
      className="mr-3 w-56"
      title={rag ? "Retrieved excerpts only (RAG baseline)" : "Your whole repo and every law in scope, in one SubQ Savant request"}
    >
      <div className="flex items-baseline justify-between text-[0.75rem]">
        <span className="font-medium text-eu">{rag ? "RAG excerpts" : "SubQ Savant context"}</span>
        <span className="text-quiet">
          {fmtTokens(tokens)} / 4M
        </span>
      </div>
      <div
        className="relative mt-1 h-2 overflow-hidden rounded-full bg-eu/10"
        role="meter"
        aria-label="SubQ Savant context used"
        aria-valuemin={0}
        aria-valuemax={SAVANT_CONTEXT}
        aria-valuenow={tokens}
      >
        {parts ? (
          <span className="absolute inset-y-0 left-0 flex gap-[2px]" style={{ width: `${used * 100}%` }}>
            {parts.map((p) => (
              <span key={p.key} className={p.cls} style={{ width: `${(p.n / (split!.code + split!.law)) * 100}%` }} />
            ))}
          </span>
        ) : (
          <span className={cn("absolute inset-y-0 left-0", rag ? "bg-quiet/50" : "bg-eu")} style={{ width: `${used * 100}%` }} />
        )}
      </div>
      {parts && (
        <p className="mt-1 flex gap-3 text-[0.7rem] text-quiet">
          {parts.map((p) => (
            <span key={p.key} className="inline-flex items-center gap-1">
              <span aria-hidden className={cn("size-2 rounded-[2px]", p.cls)} />
              {p.label} {fmtTokens(p.n)}
            </span>
          ))}
        </p>
      )}
    </div>
  );
}

function Stat({ label, value, title }: { label: string; value: string; title?: string }) {
  return (
    <div className="px-3 first:pl-0" title={title}>
      <dt className="text-quiet">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

function ExportMenu({ auditId }: { auditId: string }) {
  const [open, setOpen] = useState(false);
  const live = isLive(`/api/audits/${auditId}/export/summary.md`);
  const files = [
    { file: "results.sarif", label: "SARIF for GitHub" },
    { file: "vault.zip", label: "Obsidian vault" },
    { file: "audit.canvas", label: "Obsidian canvas" },
    { file: "summary.md", label: "Summary (Markdown)" },
    { file: "findings.json", label: "Findings (JSON)" },
  ] as const;
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rule px-2.5 text-[0.85rem] hover:border-eu/40"
      >
        <Download className="size-3.5" aria-hidden /> Export
      </button>
      {open && (
        <ul className="absolute right-0 z-20 mt-1 w-52 overflow-hidden rounded-lg border border-rule bg-surface py-1 shadow-lg">
          {files.map((f) => (
            <li key={f.file}>
              <a
                href={live ? exportUrl(auditId, f.file) : undefined}
                download={live || undefined}
                aria-disabled={!live}
                title={live ? undefined : "Available once the engine is connected"}
                className={cn("block px-3 py-2 text-[0.88rem]", live ? "hover:bg-paper" : "cursor-not-allowed text-quiet")}
              >
                {f.label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Workspace({ audit, profile }: { audit: AuditRecord; profile: ApplicabilityProfile }) {
  const [selected, setSelected] = useState<string>(audit.findings[0]?.id ?? "");
  const [filter, setFilter] = useState<Severity | "all">("all");
  const findings = audit.findings.filter((f) => filter === "all" || f.severity === filter);
  const finding = audit.findings.find((f) => f.id === selected);
  const { data: reviews, mutate } = useReviews(audit.id);
  const byFinding = new Map((reviews ?? []).map((r) => [r.finding_id, r]));
  const graded = audit.findings.filter((f) => byFinding.has(f.id)).length;

  const save = async (findingId: string, verdict: Verdict, note: string | null) => {
    const local: FindingReview = { finding_id: findingId, fingerprint: "", verdict, note, created_at: new Date().toISOString() };
    const merge = (list: FindingReview[] | undefined, r: FindingReview) => [...(list ?? []).filter((x) => x.finding_id !== findingId), r];
    await mutate(
      async (list) => merge(list, (await reviewFinding(audit.id, findingId, verdict, note)) ?? local),
      { optimisticData: (list) => merge(list, local), rollbackOnError: true, revalidate: false }
    );
  };

  return (
    <div className="grid flex-1 @3xl:grid-cols-[20rem_minmax(0,1fr)] @6xl:grid-cols-[16rem_22rem_minmax(0,1fr)]">
      <ProfilePane auditId={audit.id} profile={profile} />

      <section
        aria-label="Findings"
        className="border-b border-rule bg-surface @3xl:sticky @3xl:top-0 @3xl:h-[calc(100dvh-3rem)] @3xl:overflow-y-auto @3xl:border-r @3xl:border-b-0"
      >
        <div className="flex gap-1 overflow-x-auto border-b border-rule px-3 py-2">
          {(["all", "critical", "high", "medium", "low"] as const).map((s) => {
            const n = s === "all" ? audit.findings.length : audit.findings.filter((f) => f.severity === s).length;
            if (!n) return null;
            return (
              <button
                key={s}
                onClick={() => setFilter(s)}
                aria-pressed={filter === s}
                className={cn(
                  "shrink-0 rounded-md px-2 py-1 text-[0.8rem] tabular-nums",
                  filter === s ? "bg-ink text-paper" : "text-quiet hover:bg-paper"
                )}
              >
                {s === "all" ? "All" : severityStyle[s].label} {n}
              </button>
            );
          })}
        </div>
        {audit.findings.length > 0 && <GradedBar graded={graded} total={audit.findings.length} reviews={byFinding} />}
        {audit.findings.length === 0 ? (
          <p className="p-4 text-[0.9rem] text-quiet">
            No findings. That doesn&rsquo;t mean the code is compliant; check the profile on the left.
          </p>
        ) : (
          <ul>
            {findings.map((f) => (
              <li key={f.id}>
                <button
                  onClick={() => setSelected(f.id)}
                  aria-current={selected === f.id}
                  className={cn(
                    "flex w-full gap-3 border-b border-rule/70 px-4 py-3 text-left",
                    selected === f.id ? "bg-eu/[0.04] shadow-[inset_3px_0_0_var(--eu)]" : "hover:bg-paper"
                  )}
                >
                  <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", severityStyle[f.severity].dot)} aria-hidden />
                  <span className="min-w-0">
                    <span className="block text-[0.9rem] font-medium leading-snug">{f.title}</span>
                    <span className="mt-1.5 flex flex-wrap items-center gap-1">
                      <span className="mr-1 text-[0.75rem] tabular-nums text-quiet">{f.id}</span>
                      {f.jurisdictions.map((j) => (
                        <Chip key={j}>{j}</Chip>
                      ))}
                      {fileCount(f) > 1 && <Chip tone="eu" title={`The evidence is in ${fileCount(f)} files, read together`}>{fileCount(f)} files</Chip>}
                      {f.citation_check.draft_only && <Chip tone="draft">Draft law</Chip>}
                      {f.citation_check.refs_ok === false && (
                        <Chip className="border-violation/30 text-violation">Check refs</Chip>
                      )}
                    </span>
                  </span>
                  <VerdictMark verdict={byFinding.get(f.id)?.verdict} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Finding detail" className="min-w-0">
        {finding ? (
          <FindingDetail
            key={finding.id}
            f={finding}
            review={byFinding.get(finding.id)}
            onReview={(verdict, note) => save(finding.id, verdict, note)}
          />
        ) : (
          <p className="p-6 text-quiet">Pick a finding.</p>
        )}
      </section>
    </div>
  );
}

function ProfilePane({ auditId, profile }: { auditId: string; profile: ApplicabilityProfile }) {
  return (
    <aside
      aria-label="Which laws apply"
      className="grid content-start gap-5 border-b border-rule bg-surface-2 p-4 @3xl:col-span-2 @3xl:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] @6xl:sticky @6xl:top-0 @6xl:col-span-1 @6xl:h-[calc(100dvh-3rem)] @6xl:grid-cols-1 @6xl:overflow-y-auto @6xl:border-r @6xl:border-b-0"
    >
      <Group title="Countries">
        <div className="flex flex-wrap gap-1.5">
          {profile.jurisdictions.map((j) => (
            <span
              key={j.code}
              title={`${COUNTRY_NAMES[j.code] ?? j.code}: ${j.reasoning}`}
              className="inline-flex items-center gap-1.5 rounded-md border border-rule bg-surface px-2 py-1 text-[0.82rem]"
            >
              <span className="font-semibold">{j.code}</span>
              <Confidence value={j.confidence} />
            </span>
          ))}
        </div>
      </Group>

      <OverrideField
        auditId={auditId}
        title="Customers"
        field="business_model"
        value={profile.business_model.value}
        options={["b2b", "b2c", "both"]}
        labels={{ b2b: "Businesses", b2c: "Consumers", both: "Both" }}
        reasoning={profile.business_model.reasoning}
      />

      <Group title="Minors">
        <p className="text-[0.88rem]">
          {profile.minors.value === "possible" ? "Possible" : profile.minors.value === "yes" ? "Yes" : "No"}
          {profile.minors.age_gates[0]?.threshold != null && (
            <span className="text-quiet">, sign-up from {profile.minors.age_gates[0].threshold}</span>
          )}
        </p>
      </Group>

      <Group title="AI features">
        {profile.ai_features.length === 0 && <p className="text-[0.88rem] text-quiet">None found</p>}
        <ul className="space-y-2">
          {profile.ai_features.map((a) => (
            <li key={a.id} className="text-[0.88rem]">
              <span className="font-medium">{a.name}</span>
              <span className="mt-0.5 flex flex-wrap gap-1">
                <Chip tone={a.risk_class === "high_risk" || a.risk_class === "prohibited" ? "draft" : "plain"}>
                  {a.risk_class.replace("_", "-")}
                </Chip>
                <Chip>{a.ai_act_role}</Chip>
              </span>
            </li>
          ))}
        </ul>
      </Group>

      <Group title="GDPR roles">
        {profile.gdpr_roles.length === 0 && <p className="text-[0.88rem] text-quiet">None found</p>}
        <ul className="space-y-1 text-[0.85rem]">
          {profile.gdpr_roles.map((r) => (
            <li key={r.data_flow} className="flex justify-between gap-2">
              <span className="truncate text-quiet">{r.data_flow}</span>
              <span>{r.role.replace("_", " ")}</span>
            </li>
          ))}
        </ul>
      </Group>

      {profile.conflicts.length > 0 && (
        <More label={`${profile.conflicts.length} open question${profile.conflicts.length > 1 ? "s" : ""}`}>
          <ul className="space-y-2 text-[0.82rem]">
            {profile.conflicts.map((c, i) => (
              <li key={i}>
                <p>{c.description}</p>
                <p className="text-quiet">{c.resolution}</p>
              </li>
            ))}
          </ul>
        </More>
      )}
    </aside>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-1.5 text-[0.78rem] font-medium text-quiet">{title}</h2>
      {children}
    </section>
  );
}

function Confidence({ value }: { value: number }) {
  return (
    <span className="relative h-1 w-8 overflow-hidden rounded-full bg-rule" aria-label={`${Math.round(value * 100)}% confident`}>
      <span className="absolute inset-y-0 left-0 bg-eu" style={{ width: `${value * 100}%` }} />
    </span>
  );
}

function OverrideField<T extends string>({
  auditId,
  title,
  field,
  value,
  options,
  labels,
  reasoning,
}: {
  auditId: string;
  title: string;
  field: string;
  value: T;
  options: T[];
  labels: Record<T, string>;
  reasoning: string;
}) {
  const { mutate } = useSWRConfig();
  const [editing, setEditing] = useState(false);
  const [next, setNext] = useState<T>(value);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "failed">("idle");

  return (
    <Group title={title}>
      {!editing ? (
        <div className="flex items-center justify-between gap-2">
          <span className="text-[0.88rem]" title={reasoning}>
            {labels[state === "saved" ? next : value]}
          </span>
          <button onClick={() => setEditing(true)} className="text-[0.78rem] font-medium text-eu hover:underline">
            Change
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex gap-1" role="radiogroup" aria-label={title}>
            {options.map((o) => (
              <button
                key={o}
                role="radio"
                aria-checked={next === o}
                onClick={() => setNext(o)}
                className={cn(
                  "rounded-md border px-2 py-1 text-[0.8rem]",
                  next === o ? "border-eu bg-eu text-white" : "border-rule bg-surface"
                )}
              >
                {labels[o]}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button
              disabled={state === "saving" || next === value}
              onClick={async () => {
                setState("saving");
                try {
                  // The engine merges by field, so only this change goes.
                  const updated = await patchProfile(auditId, [{ field, value: next, note: "Changed in the profile pane" }]);
                  setState("saved");
                  setEditing(false);
                  // The engine answers with the new revision, queued: the workspace switches to progress.
                  if (updated) void mutate(`/api/audits/${auditId}`, updated, { revalidate: false });
                } catch {
                  setState("failed");
                }
              }}
              className="rounded-md bg-eu px-2.5 py-1 text-[0.8rem] font-medium text-white disabled:opacity-40"
            >
              {state === "saving" ? "Re-checking…" : "Save and re-check"}
            </button>
            <button onClick={() => setEditing(false)} className="text-[0.8rem] text-quiet hover:text-ink">
              Cancel
            </button>
          </div>
        </div>
      )}
      {state === "saved" && !isLive(`/api/audits/${auditId}/profile`) && (
        <p className="mt-1 text-[0.75rem] text-eu">Saved. Sample data doesn&rsquo;t change.</p>
      )}
      {state === "failed" && <p className="mt-1 text-[0.75rem] text-violation">Couldn&rsquo;t save. Is the engine running?</p>}
    </Group>
  );
}

const VERDICTS: { v: Verdict; label: string; icon: typeof Check; on: string }[] = [
  { v: "right", label: "Right", icon: Check, on: "border-ok bg-ok text-paper" },
  { v: "wrong", label: "Wrong", icon: X, on: "border-violation bg-violation text-paper" },
  { v: "unsure", label: "Not sure", icon: CircleHelp, on: "border-ink bg-ink text-paper" },
];

/** Distinct files in a finding's evidence: more than one means EU Cop connected code across the repo. */
function fileCount(f: Finding) {
  return new Set(f.chain.evidence.map((e) => e.file)).size;
}

function VerdictMark({ verdict }: { verdict?: Verdict }) {
  if (!verdict) return null;
  const d = VERDICTS.find((x) => x.v === verdict)!;
  const Icon = d.icon;
  return (
    <span
      title={`You graded this ${d.label.toLowerCase()}`}
      className={cn(
        "ml-auto mt-0.5 grid size-5 shrink-0 place-items-center rounded-full",
        verdict === "right" ? "bg-ok/12 text-ok" : verdict === "wrong" ? "bg-violation/10 text-violation" : "bg-quiet/10 text-quiet"
      )}
    >
      <Icon className="size-3" aria-hidden />
      <span className="sr-only">Graded {d.label.toLowerCase()}</span>
    </span>
  );
}

/** How much of this audit you have graded: one bar, split by verdict. */
function GradedBar({ graded, total, reviews }: { graded: number; total: number; reviews: Map<string, FindingReview> }) {
  const count = (v: Verdict) => [...reviews.values()].filter((r) => r.verdict === v).length;
  const parts = [
    { v: "right", n: count("right"), cls: "bg-ok" },
    { v: "wrong", n: count("wrong"), cls: "bg-violation" },
    { v: "unsure", n: count("unsure"), cls: "bg-quiet" },
  ];
  return (
    <div className="border-b border-rule px-4 py-2.5">
      <div className="flex items-baseline justify-between text-[0.78rem]">
        <span className="text-quiet">
          You graded <span className="font-medium text-ink tabular-nums">{graded}</span> of {total}
        </span>
        {graded > 0 && (
          <span className="text-quiet">
            {parts[0].n} right · {parts[1].n} wrong{parts[2].n ? ` · ${parts[2].n} not sure` : ""}
          </span>
        )}
      </div>
      <div className="mt-1.5 flex h-1.5 gap-[2px] overflow-hidden rounded-full bg-rule/50" aria-hidden>
        {parts.map((p) => (p.n ? <span key={p.v} className={p.cls} style={{ width: `${(p.n / total) * 100}%` }} /> : null))}
      </div>
    </div>
  );
}

function ReviewCard({ review, onReview }: { review?: FindingReview; onReview: (v: Verdict, note: string | null) => Promise<void> }) {
  const [note, setNote] = useState(review?.note ?? "");
  const [state, setState] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const send = async (v: Verdict, n: string | null) => {
    setState("saving");
    try {
      await onReview(v, n);
      setState("saved");
    } catch {
      setState("failed");
    }
  };
  const noteChanged = (review?.note ?? "") !== note.trim();

  return (
    <section aria-label="Your review" className="mt-8 rounded-xl border border-rule bg-surface-2 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-[0.95rem] font-semibold">Is this finding right?</h3>
        <span className="text-[0.75rem] text-quiet" aria-live="polite">
          {state === "saving" ? "Saving…" : state === "saved" ? "Saved" : state === "failed" ? "Couldn\u2019t save. Is the engine running?" : ""}
        </span>
      </div>
      <div role="radiogroup" aria-label="Your verdict" className="mt-3 flex flex-wrap gap-2">
        {VERDICTS.map(({ v, label, icon: Icon, on }) => {
          const active = review?.verdict === v;
          return (
            <button
              key={v}
              role="radio"
              aria-checked={active}
              onClick={() => send(v, note.trim() || null)}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[0.88rem] font-medium transition-colors",
                active ? on : "border-rule bg-surface hover:border-ink/30"
              )}
            >
              <Icon className="size-4" aria-hidden /> {label}
            </button>
          );
        })}
      </div>
      {review && (
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (noteChanged) send(review.verdict, note.trim() || null);
          }}
        >
          <label className="sr-only" htmlFor="review-note">Note</label>
          <input
            id="review-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={review.verdict === "wrong" ? "What's wrong with it? (optional)" : "Add a note (optional)"}
            className="h-9 min-w-0 flex-1 rounded-lg border border-rule bg-surface px-3 text-[0.88rem] placeholder:text-quiet focus:border-eu focus:outline-none"
          />
          <button
            type="submit"
            disabled={!noteChanged}
            className="h-9 rounded-lg border border-rule bg-surface px-3 text-[0.85rem] disabled:opacity-40"
          >
            Save note
          </button>
        </form>
      )}
      <p className="mt-2.5 text-[0.75rem] text-quiet">Your grade goes on the trace and into EU Cop&rsquo;s measured precision.</p>
    </section>
  );
}

function FindingDetail({
  f,
  review,
  onReview,
}: {
  f: Finding;
  review?: FindingReview;
  onReview: (v: Verdict, note: string | null) => Promise<void>;
}) {
  const files = fileCount(f);
  const steps = [
    {
      title: files > 1 ? `Code, ${files} files` : "Code",
      body: (
        <div className="space-y-2">
          {f.chain.evidence.map((e, i) => (
            <CodeBlock key={i} ev={e} />
          ))}
        </div>
      ),
    },
    {
      title: "Why it applies",
      body: (
        <div className="space-y-1.5">
          <p className="text-[0.9rem]">{f.applies_because}</p>
          {f.citation_check.refs_ok === false && (
            <p className="mt-2 flex items-start gap-1.5 text-[0.8rem] text-violation">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              A file or line named here isn&rsquo;t in the repo. Check it before you rely on this.
            </p>
          )}
          <More>
            <p className="text-[0.85rem] text-quiet">{f.chain.applicability.explanation}</p>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {f.chain.applicability.profile_fields.map((p) => (
                <Chip key={p} tone="eu">
                  {p}
                </Chip>
              ))}
            </div>
          </More>
        </div>
      ),
    },
    {
      title: "The law",
      body: (
        <div className="space-y-2">
          {f.chain.provisions.map((p, i) => (
            <LawQuote key={i} p={p} />
          ))}
        </div>
      ),
    },
    { title: "What's wrong", body: <p className="text-[0.9rem] leading-relaxed">{f.chain.finding}</p> },
    {
      title: "Fix",
      body: (
        <div className="space-y-2">
          <p className="text-[0.9rem]">{f.chain.fix.description}</p>
          {f.chain.fix.patch && <PatchBlock patch={f.chain.fix.patch} />}
        </div>
      ),
    },
  ];

  return (
    <article className="mx-auto max-w-3xl px-6 py-6">
      <div className="flex flex-wrap items-center gap-2">
        <SeverityPill s={f.severity} />
        <span className="text-[0.8rem] tabular-nums text-quiet">{f.id}</span>
        {f.jurisdictions.map((j) => (
          <Chip key={j}>{j}</Chip>
        ))}
      </div>
      <h2 className="mt-2 text-[1.35rem] font-semibold leading-tight tracking-[-0.02em]">{f.title}</h2>

      {f.citation_check.draft_only && (
        <p className="mt-3 flex items-start gap-2 rounded-lg border border-gold bg-gold/12 px-3 py-2 text-[0.85rem]">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          Based on draft law only. This isn&rsquo;t a requirement today.
        </p>
      )}

      <ol className="mt-6 space-y-6">
        {steps.map((s, i) => (
          <li key={s.title} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-3">
            <span className="grid size-6 place-items-center rounded-full bg-eu/6 text-[0.75rem] font-semibold text-eu">
              {i + 1}
            </span>
            <div>
              <h3 className="mb-2 text-[0.82rem] font-medium text-quiet">{s.title}</h3>
              {s.body}
            </div>
          </li>
        ))}
      </ol>

      <ReviewCard review={review} onReview={onReview} />

      <footer className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-4">
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[0.8rem]">
          <CheckItem ok={f.citation_check.quotes_ok} label="Quote matches the law" />
          <CheckItem ok={f.citation_check.evidence_ok} label="Lines exist in the code" />
          {f.citation_check.refs_ok !== undefined && (
            <CheckItem ok={f.citation_check.refs_ok} label="References exist in the code" />
          )}
          <li className="text-quiet">Confidence {Math.round(f.confidence * 100)}%</li>
        </ul>
        <button
          onClick={() => askAgent(`Explain ${f.id}: ${f.title}`)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-rule px-3 py-1.5 text-[0.85rem] hover:border-eu/40"
        >
          <MessageSquare className="size-3.5" aria-hidden /> Ask about this
        </button>
      </footer>
    </article>
  );
}

function CheckItem({ ok, label }: { ok: boolean; label: string }) {
  return (
    <li className={cn("inline-flex items-center gap-1.5", ok ? "text-eu" : "text-violation")}>
      {ok ? <Check className="size-3.5" aria-hidden /> : <X className="size-3.5" aria-hidden />}
      {ok ? label : `Not verified: ${label.toLowerCase()}`}
    </li>
  );
}

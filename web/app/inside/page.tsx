import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site/site-chrome";
import { REPO_URL } from "@/lib/config";
import { showcase } from "@/lib/showcase";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Inside EU Cop: the parts, the experiments, time and cost",
  description:
    "How EU Cop uses SubQ Savant's 4M-token context, what each part does, every experiment we ran, what an audit costs and how we grade it. Not legal advice.",
};

const M = 1_000_000;
const WINDOW = 4 * M;
/** SubQ's own count of the law corpus (47 acts), from a request that sent only the law (15 Dec 2026). */
const LAW = 1_325_432;
const fmt = (n: number) => `${(n / M).toFixed(2)}M`;
const pct = (n: number) => `${(n / WINDOW) * 100}%`;

/**
 * Size of one SubQ Savant request, as SubQ counted it (prompt_tokens of the run's first call, 15 Dec 2026 traces in
 * engine/data/eu-cop.db; the real codebase from lib/showcase.ts). The code share is the total minus the law, so it is
 * approximate; the retrieval split assumes its 100k law budget was filled.
 */
const contexts: {
  name: string;
  note: string;
  total: number;
  law: number;
  /** What the non-law part holds, when it is more than one repo's code. */
  rest?: string;
  approxTotal?: boolean;
  approxLaw?: boolean;
}[] = [
  { name: "HireFlow audit", note: "AI hiring demo, NL and BG", total: 1_400_000, law: LAW },
  { name: "Flip test", note: "HireFlow before and after one change", total: 1_486_000, law: LAW, rest: "two repo versions and both audits", approxTotal: true },
  { name: "Quillon audit", note: "AI finance demo, DE, FR and NL", total: 2_080_000, law: LAW },
  { name: "A real codebase", note: showcase.repo, total: showcase.firstRequest.prompt, law: LAW },
  { name: "Retrieval baseline", note: "what a search returned on Quillon", total: 192_000, law: 100_000, approxLaw: true },
];

const parts: { name: string; does: string; where: string; href: string; link: string }[] = [
  {
    name: "Engine",
    does: "Packs the repo and the law into one request, runs the SubQ calls, checks every citation and serves the API.",
    where: "engine/",
    href: `${REPO_URL}/tree/main/engine`,
    link: "Code",
  },
  {
    name: "GitHub check",
    does: "Runs on every push and pull request. Posts a summary, comments on the changed lines and sets a check that can block the merge.",
    where: "action/",
    href: `${REPO_URL}/blob/main/action/README.md`,
    link: "Set it up",
  },
  {
    name: "CLI",
    does: "Audits a folder or a diff on your machine. Writes SARIF, Markdown, an Obsidian vault and JSON Canvas.",
    where: "eu-cop audit <path>",
    href: `${REPO_URL}#readme`,
    link: "Commands",
  },
  {
    name: "Web app and chat",
    does: "Which laws apply and why, findings with the code and the law side by side, and a chat agent that proposes changes only as cards you approve.",
    where: "web/",
    href: "/audits",
    link: "Open the app",
  },
  {
    name: "Eval",
    does: "Our own eval system, modelled on Langfuse. It traces every SubQ call, scores runs against hidden answer keys, compares them with a retrieval baseline and queues doubtful findings for people.",
    where: "engine/src/eval/",
    href: "#graded",
    link: "How we grade",
  },
];

const uses: { step: string; model: "Savant" | "Snap"; what: string }[] = [
  { step: "Which laws apply", model: "Savant", what: "Reads the whole repo and the whole law in one request and works out countries, B2B or B2C, minors and the AI Act role, citing file and line." },
  { step: "Findings", model: "Savant", what: "Same cached context. Writes each finding as code, reason, quoted article and fix, then sweeps for anything it missed." },
  { step: "Repair", model: "Savant", what: "Gets one round to fix citations that failed the mechanical check. Whatever still fails is shown as unverified." },
  { step: "Flip test", model: "Savant", what: "Reads the law and both versions of the repo in one request and explains what a single change did to the legal picture." },
  { step: "Chat and corrections", model: "Savant", what: "Answers follow-ups and applies corrections such as “we don’t serve Bulgaria” on the cached context." },
  { step: "Retrieval baseline", model: "Savant", what: "Same model and prompts, but only the 0.16–0.19M tokens a search returned. It shows what full context adds." },
  { step: "Judge", model: "Snap", what: "Scores each finding 1–5 on evidence, applicability, provision fit and fix, and how likely it is real. A different model, so Savant never grades itself." },
];

/** eval/results/2026-12-15-summary.md, flip test section, in plain words. */
const flips: { change: string; effect: string }[] = [
  { change: "Turn on interview emotion analysis", effect: "One boolean. The medium “prohibited if enabled” finding becomes critical under AI Act Art. 5(1)(f), in force since 2 Feb 2025." },
  { change: "Remove the paid consumer plan", effect: "The consumer-contract findings (withdrawal right, pre-ticked renewal, fake countdown) disappear. The AI Act picture stays the same." },
  { change: "Remove the Bulgarian market", effect: "Bulgaria drops out and so does the exposed national ID number. Savant notes the GDPR can still reach users in Bulgaria." },
  { change: "Remove sign-up for 14-year-olds", effect: "Minors goes from yes to no, and the child-consent finding under Dutch and Bulgarian law falls away." },
];

/** action/README.md, "What it costs and how long it takes" (measured on local full audits). */
const times: { label: string; from: number; to: number; typical?: number; note?: string }[] = [
  { label: "Which laws apply", from: 4, to: 13 },
  { label: "Findings", from: 4, to: 20 },
  { label: "Coverage sweep", from: 6, to: 13 },
  { label: "Full audit", from: 12, to: 40, typical: 24 },
];
const T_MAX = 40;

const grading: { name: string; body: string }[] = [
  {
    name: "Test repos with a right answer",
    body: "HireFlow and Quillon are apps we wrote with planted problems, decoys that look wrong but are compliant, and variants that change one thing.",
  },
  {
    name: "Answer keys the model never sees",
    body: "Each key carries a marker string, and the packer refuses any file that contains it.",
  },
  {
    name: "Scored without a model",
    body: "Findings are matched one to one to the key, giving precision, recall, F1, cross-file recall, decoys flagged, profile accuracy and flip consistency.",
  },
  {
    name: "Citations checked without a model",
    body: "Every cited line must contain the quoted code, and every quote must appear in the cited article. A law’s status comes from the corpus, never from the model.",
  },
  {
    name: "A second model as judge",
    body: "SubQ Snap reads the cited code and the full articles and scores each finding.",
  },
  {
    name: "People check the judge",
    body: "Findings that match nothing in the key, or match a point the key marks as debatable, wait in a review queue. A person reads the judge’s scores and agrees or disagrees, and we measure how often they agree (Cohen’s κ).",
  },
  {
    name: "A fair baseline",
    body: "The retrieval run uses the same model, prompts, schemas and checks. A case that fails on either side is left out of both averages.",
  },
  {
    name: "Every call traced",
    body: "Prompt, cached, output and reasoning tokens, latency and cost for each SubQ call, with the prompt version on every run.",
  },
];

const h2 = "text-[clamp(2rem,4vw,3rem)] font-bold leading-[1.05] tracking-[-0.03em]";
const lead = "mt-5 max-w-[40rem] text-[1.05rem] leading-[1.65] text-quiet";

function More({ label = "More", children }: { label?: string; children: React.ReactNode }) {
  return (
    <details className="group mt-3">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-[0.88rem] font-medium text-eu [&::-webkit-details-marker]:hidden">
        <span className="group-open:hidden">{label}</span>
        <span className="hidden group-open:inline">Less</span>
        <span aria-hidden className="transition-transform group-open:rotate-90">&rsaquo;</span>
      </summary>
      <div className="mt-3 space-y-2 text-[0.92rem] leading-[1.6] text-quiet">{children}</div>
    </details>
  );
}

function Status({ done, children }: { done: boolean; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[0.82rem] text-quiet">
      <span aria-hidden className={cn("size-1.5 rounded-full", done ? "bg-ok" : "bg-gold ring-2 ring-gold/30")} />
      {children}
    </span>
  );
}

function ContextMap() {
  return (
    <figure className="overflow-hidden rounded-xl border border-rule bg-surface">
      <figcaption className="flex flex-wrap items-center justify-between gap-3 border-b border-rule px-5 py-3 text-[0.9rem]">
        <span className="font-medium">What one SubQ Savant request holds, out of 4M tokens</span>
        <span className="flex items-center gap-4 text-quiet">
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="size-2.5 rounded-[2px] bg-viz-law" />
            Law
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="size-2.5 rounded-[2px] bg-viz-code" />
            Code
          </span>
        </span>
      </figcaption>
      <div className="px-5 pb-4 pt-3">
        <div className="hidden grid-cols-[13rem_minmax(0,1fr)] gap-x-6 sm:grid" aria-hidden>
          <span />
          <div className="relative h-5 text-[0.75rem] tabular-nums text-quiet">
            {[0, 1, 2, 3, 4].map((t) => (
              <span
                key={t}
                className={cn("absolute top-0", t === 0 ? "" : t === 4 ? "-translate-x-full" : "-translate-x-1/2")}
                style={{ left: `${t * 25}%` }}
              >
                {t === 0 ? "0" : `${t}M`}
              </span>
            ))}
          </div>
        </div>
        <ul>
          {contexts.map((c) => {
            const code = c.total - c.law;
            const lawT = c.approxLaw ? "~" : "";
            const totT = c.approxTotal ? "~" : "";
            return (
              <li key={c.name} className="grid gap-x-6 gap-y-1.5 border-b border-rule/60 py-3 last:border-0 sm:grid-cols-[13rem_minmax(0,1fr)]">
                <div>
                  <p className="text-[0.95rem] font-medium leading-snug">{c.name}</p>
                  <p className="text-[0.8rem] leading-snug text-quiet">{c.note}</p>
                </div>
                <div>
                  <div
                    className="relative flex h-6 gap-[2px] rounded-[4px] outline outline-1 -outline-offset-1 outline-dashed outline-rule"
                    title={`${c.name}: ${lawT}${fmt(c.law)} law + ~${fmt(code)} ${c.rest ?? "code"} = ${totT}${fmt(c.total)} of 4M`}
                    aria-hidden
                  >
                    {[1, 2, 3].map((t) => (
                      <span key={t} className="absolute inset-y-0 w-px bg-rule" style={{ left: `${t * 25}%` }} />
                    ))}
                    <span className="relative rounded-l-[4px] bg-viz-law" style={{ width: pct(c.law) }} />
                    <span className="relative rounded-r-[4px] bg-viz-code" style={{ width: pct(code) }} />
                  </div>
                  <p className="mt-1.5 text-[0.8rem] text-quiet">
                    {lawT}
                    {fmt(c.law)} law + ~{fmt(code)} {c.rest ?? "code"} ={" "}
                    <span className="font-semibold text-ink">
                      {totT}
                      {fmt(c.total)}
                    </span>
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="border-t border-rule px-5 py-2.5 text-[0.78rem] leading-snug text-quiet">
        Totals are SubQ&rsquo;s own token counts for the first request of each run. The law share includes the
        instructions, a few thousand tokens; the code share is the rest, so it is approximate. The law goes first and is the same for every audit, so SubQ serves it from
        cache.
      </p>
    </figure>
  );
}

function TimeChart() {
  return (
    <div className="overflow-hidden rounded-xl border border-rule bg-surface">
      <p className="border-b border-rule px-5 py-3 text-[0.9rem] font-medium">Minutes, measured on full audits</p>
      <div className="px-5 pb-4 pt-3">
        <div className="hidden grid-cols-[11rem_minmax(0,1fr)] gap-x-6 sm:grid" aria-hidden>
          <span />
          <div className="relative h-5 text-[0.75rem] tabular-nums text-quiet">
            {[0, 10, 20, 30, 40].map((t) => (
              <span
                key={t}
                className={cn("absolute top-0", t === 0 ? "" : t === T_MAX ? "-translate-x-full" : "-translate-x-1/2")}
                style={{ left: `${(t / T_MAX) * 100}%` }}
              >
                {t}
              </span>
            ))}
          </div>
        </div>
        <ul>
          {times.map((t) => (
            <li key={t.label} className="grid gap-x-6 gap-y-1 py-2.5 sm:grid-cols-[11rem_minmax(0,1fr)] sm:items-center">
              <p className="text-[0.92rem] leading-snug">
                {t.label}
                {t.note && <span className="block text-[0.78rem] text-quiet">{t.note}</span>}
              </p>
              <div>
                <div className="relative h-4" title={`${t.label}: ${t.from}–${t.to} min${t.typical ? `, about ${t.typical} typically` : ""}`} aria-hidden>
                  {[1, 2, 3].map((g) => (
                    <span key={g} className="absolute inset-y-0 w-px bg-rule/70" style={{ left: `${g * 25}%` }} />
                  ))}
                  <span
                    className="absolute inset-y-0.5 rounded-[4px] bg-eu/25 ring-1 ring-inset ring-eu/50"
                    style={{ left: `${(t.from / T_MAX) * 100}%`, width: `${((t.to - t.from) / T_MAX) * 100}%` }}
                  />
                  {t.typical && (
                    <span className="absolute -inset-y-0.5 w-[3px] -translate-x-1/2 rounded-full bg-eu" style={{ left: `${(t.typical / T_MAX) * 100}%` }} />
                  )}
                </div>
                <p className="mt-1 text-[0.8rem] text-quiet">
                  {t.from}&ndash;{t.to} min{t.typical ? `, about ${t.typical} typically` : ""}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** eval/results/2026-12-15/incremental/README.md: one run each, measured locally with the CLI the Action runs. */
const prRuns: { label: string; seconds: number; cost: string; note: string }[] = [
  { label: "Full audit of PR #2 on GitHub", seconds: 35 * 60, cost: "$0.23", note: "35 min" },
  { label: "Incremental: emotion flag on", seconds: 91, cost: "$0.024", note: "91 s" },
  { label: "Incremental: changelog only", seconds: 14, cost: "$0.021", note: "14 s" },
];

function PullRequestSpeed() {
  const max = prRuns[0].seconds;
  return (
    <div className="mt-6 overflow-hidden rounded-xl border border-rule bg-surface">
      <div className="border-b border-rule px-5 py-3">
        <p className="text-[1.05rem] font-semibold">A pull request: 91 seconds instead of 35 minutes</p>
        <p className="mt-1 text-[0.88rem] leading-[1.55] text-quiet">
          After a full audit of main, a PR audit skips the first step and the sweep and asks only about what changed.
          The whole repo and the law stay in context, and 95% of the input comes from cache.
        </p>
      </div>
      <ul className="px-5 py-3">
        {prRuns.map((r) => (
          <li key={r.label} className="grid gap-x-6 gap-y-1 py-2 sm:grid-cols-[13rem_minmax(0,1fr)] sm:items-center">
            <p className="text-[0.9rem] leading-snug">{r.label}</p>
            <div>
              <div className="relative h-4" title={`${r.label}: ${r.note}, ${r.cost}`} aria-hidden>
                <span
                  className="absolute inset-y-0.5 left-0 min-w-[4px] rounded-r-[4px] bg-eu"
                  style={{ width: `${(r.seconds / max) * 100}%` }}
                />
              </div>
              <p className="mt-1 text-[0.8rem] text-quiet">
                {r.note}, {r.cost}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <p className="border-t border-rule px-5 py-2.5 text-[0.78rem] leading-snug text-quiet">
        One run each. The incremental runs were measured locally with the same CLI the GitHub Action runs.
      </p>
    </div>
  );
}

/**
 * The cache test: one identical request (instructions + the whole law + Quillon + a one-line task, low effort) sent
 * six ways on 15 Dec 2026. Source: eval/results/2026-12-15/cag/results.json. One run; each line is one observation.
 */
const cacheTest: { call: string; note: string; tokens: number; cached: number; ttft: number; cost: number }[] = [
  { call: "First time", note: "Quillon, cold", tokens: 2_084_367, cached: 0, ttft: 56.3, cost: 0.208 },
  { call: "Same request, at once", note: "sent as soon as the first returned", tokens: 2_084_367, cached: 2_084_352, ttft: 12.2, cost: 0.021 },
  { call: "Same request, 10 s later", note: "", tokens: 2_084_367, cached: 2_084_352, ttft: 11.3, cost: 0.021 },
  { call: "Same request, 60 s later", note: "", tokens: 2_084_367, cached: 2_084_352, ttft: 14.9, cost: 0.021 },
  { call: "Another repo, same key", note: "HireFlow with the same instructions and law", tokens: 1_393_028, cached: 1_325_440, ttft: 12.2, cost: 0.02 },
  { call: "Same request, another key", note: "identical content, different cache key", tokens: 2_084_367, cached: 0, ttft: 48.6, cost: 0.208 },
];
const TTFT_MAX = 60;

function CacheTest() {
  return (
    <div className="mt-12 overflow-hidden rounded-xl border border-rule bg-surface">
      <div className="border-b border-rule px-5 py-4">
        <p className="text-[1.05rem] font-semibold">The cache, tested: 10&times; cheaper input</p>
        <p className="mt-1 max-w-[52rem] text-[0.9rem] leading-[1.6] text-quiet">
          We sent one 2.08M-token request five times, and a HireFlow request once on the same key. From cache it cost $0.021 instead of $0.208, and the first token
          came after 12 seconds instead of 56. The cache key decides: the same content under another key read nothing.
          So EU Cop gives every repo one key, made from the law and the prompt version, and any audit can reuse the
          law another audit cached.
        </p>
      </div>
      <div className="px-5 pb-2 pt-3">
        <div className="hidden grid-cols-[15rem_minmax(0,1fr)_9rem] gap-x-6 sm:grid" aria-hidden>
          <span className="text-[0.75rem] text-quiet">Seconds to the first token</span>
          <div className="relative h-5 text-[0.75rem] tabular-nums text-quiet">
            {[0, 15, 30, 45, 60].map((t) => (
              <span
                key={t}
                className={cn("absolute top-0", t === 0 ? "" : t === TTFT_MAX ? "-translate-x-full" : "-translate-x-1/2")}
                style={{ left: `${(t / TTFT_MAX) * 100}%` }}
              >
                {t}
              </span>
            ))}
          </div>
          <span className="text-right text-[0.75rem] text-quiet">Cost</span>
        </div>
        <ol>
          {cacheTest.map((r, i) => {
            const hit = r.cached / r.tokens;
            return (
              <li
                key={r.call}
                className="grid gap-x-6 gap-y-1 border-b border-rule/60 py-3 last:border-0 sm:grid-cols-[15rem_minmax(0,1fr)_9rem] sm:items-center"
              >
                <div>
                  <p className="text-[0.92rem] font-medium leading-snug">
                    <span className="mr-2 text-quiet">{i + 1}</span>
                    {r.call}
                  </p>
                  {r.note && <p className="text-[0.78rem] leading-snug text-quiet">{r.note}</p>}
                </div>
                <div>
                  <div className="relative h-4" title={`${r.call}: ${r.ttft} s to the first token`} aria-hidden>
                    {[1, 2, 3].map((t) => (
                      <span key={t} className="absolute inset-y-0 w-px bg-rule" style={{ left: `${t * 25}%` }} />
                    ))}
                    <span
                      className={cn("absolute inset-y-0.5 left-0 rounded-r-[4px]", hit > 0.5 ? "bg-eu" : "bg-eu/25")}
                      style={{ width: `${(r.ttft / TTFT_MAX) * 100}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[0.8rem] text-quiet">
                    {Math.round(r.ttft)} s,{" "}
                    {r.cached ? (
                      <span className="text-ink">
                        {fmt(r.cached)} of {fmt(r.tokens)} from cache
                      </span>
                    ) : (
                      <>{fmt(r.tokens)}, none from cache</>
                    )}
                  </p>
                </div>
                <p className="text-[0.85rem] sm:text-right">
                  <span className="text-quiet sm:hidden">Cost </span>${r.cost.toFixed(3)}
                </p>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="space-y-1.5 border-t border-rule px-5 py-3 text-[0.8rem] leading-[1.55] text-quiet">
        <p>
          The task here is one line, so these times are almost all reading. In an audit Savant also reasons for
          minutes, which the cache doesn&rsquo;t shorten. There the shared key saves about $0.12 and part of the cold
          read on each first call; the calls after it were already cached.
        </p>
        <p>One run; each line is one observation. Not legal advice.</p>
      </div>
    </div>
  );
}

export default function Inside() {
  return (
    <div className="paper-grid flex min-h-full flex-col text-ink">
      <SiteHeader current="inside" />

      <main id="main" className="flex-1">
        {/* Intro and the context map */}
        <section className="mx-auto max-w-6xl px-5 pt-16 sm:px-8 sm:pt-24">
          <h1 className="max-w-[16ch] text-[clamp(2.6rem,6vw,4.6rem)] font-extrabold leading-[0.97] tracking-[-0.04em]">
            Inside EU Cop
          </h1>
          <p className="mt-6 max-w-[40rem] text-[1.15rem] leading-[1.6] text-quiet">
            What each part does, how it uses SubQ Savant&rsquo;s 4M-token context, what we tested and what it costs.
            Every number on this page comes from our own runs in December 2026.
          </p>
          <div className="mt-12">
            <ContextMap />
          </div>
        </section>

        {/* Parts */}
        <section id="parts" className="mx-auto mt-28 max-w-6xl scroll-mt-24 px-5 sm:mt-32 sm:px-8">
          <h2 className={h2}>The parts</h2>
          <p className={lead}>One engine, three ways to use it, and an eval system that grades it.</p>
          <dl className="mt-10 border-t border-rule">
            {parts.map((p) => (
              <div key={p.name} className="grid gap-2 border-b border-rule py-6 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_auto] sm:gap-8">
                <dt>
                  <span className="block text-[1.1rem] font-semibold tracking-[-0.01em]">{p.name}</span>
                  <code className="mt-1 block font-mono text-[0.78rem] text-quiet">{p.where}</code>
                </dt>
                <dd className="max-w-[40rem] text-[1rem] leading-[1.6] text-quiet">{p.does}</dd>
                <dd className="text-[0.9rem]">
                  {p.href.startsWith("/") || p.href.startsWith("#") ? (
                    <Link href={p.href} className="font-medium text-eu hover:underline">
                      {p.link}
                    </Link>
                  ) : (
                    <a href={p.href} className="font-medium text-eu hover:underline">
                      {p.link}
                    </a>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* How it uses SubQ */}
        <section id="subq" className="mx-auto mt-28 max-w-6xl scroll-mt-24 px-5 sm:mt-32 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16">
            <div>
              <h2 className={cn(h2, "max-w-[14ch]")}>Where SubQ does the work</h2>
              <p className={lead}>
                Every model call runs on SubQ. Savant reads and reasons; Snap judges. Every request opens with the
                instructions and the law, then the repo, then the task.
              </p>
              <div className="mt-8 rounded-xl border border-rule bg-surface p-5">
                <p className="text-[1.05rem] font-semibold">The law is read once and reused</p>
                <p className="mt-2 text-[0.95rem] leading-[1.6] text-quiet">
                  All 47 acts share one SubQ cache key across every audit of every repo, so the law one audit cached
                  can be there for the next. In our latest HireFlow audit,
                  4.18M of its 5.59M prompt tokens came from cache. Cached tokens cost $0.01 per million instead of
                  $0.10.
                </p>
                <More>
                  <p>
                    The cache works across repos: the first request of the {showcase.repo} audit got{" "}
                    {fmt(showcase.firstRequest.cached)} tokens from cache, left there by an audit of a different repo.
                  </p>
                  <p>
                    It works the other way too: incremental HireFlow runs read 1.33M law tokens from cache that Quillon
                    audits had filled. In 3 of the 5 Quillon audits, the first call read the whole law from cache. The
                    findings step, repairs, profile corrections and chat start from the same
                    cached prefix, so a follow-up costs a fraction of the first read.
                  </p>
                  <p>
                    In the app, every audit shows this call by call: click the Cached figure at the top.{" "}
                    <Link href="/audits/6318ac8b-2558-4a68-9bf0-9b146cc0c4c9" className="text-eu hover:underline">
                      See the HireFlow audit
                    </Link>
                  </p>
                </More>
              </div>
            </div>

            <ol className="self-start border-t border-rule">
              {uses.map((u) => (
                <li key={u.step} className="grid gap-1.5 border-b border-rule py-4 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)] sm:gap-6">
                  <p className="flex items-baseline gap-2">
                    <span className="font-semibold leading-snug">{u.step}</span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-px text-[0.72rem] font-medium",
                        u.model === "Snap" ? "bg-gold/25 text-gold-ink" : "bg-eu/10 text-eu",
                      )}
                    >
                      {u.model}
                    </span>
                  </p>
                  <p className="text-[0.95rem] leading-[1.6] text-quiet">{u.what}</p>
                </li>
              ))}
            </ol>
          </div>
          <CacheTest />
        </section>

        {/* Experiments */}
        <section id="experiments" className="mx-auto mt-28 max-w-6xl scroll-mt-24 px-5 sm:mt-32 sm:px-8">
          <h2 className={h2}>What we tested</h2>
          <p className={lead}>
            Six experiments, from planted problems with a known answer to a real pull request. We report them as they
            came out, including where full context lost.
          </p>

          <div className="mt-10 grid gap-px overflow-hidden rounded-xl border border-rule bg-rule lg:grid-cols-2">
            <article className="bg-surface p-6">
              <Status done>Done &middot; 5 test cases</Status>
              <h3 className="mt-2 text-[1.2rem] font-semibold tracking-[-0.01em]">Full context against retrieval</h3>
              <p className="mt-2 text-[0.97rem] leading-[1.6] text-quiet">
                Does reading everything beat reading what a search returns? On HireFlow, retrieval scored higher
                overall: F1 0.75 against 0.68. Full context was more precise (0.82 against 0.79), and every one of its
                law quotes checked out.
              </p>
              <More>
                <p>
                  One full-context case returned only 2 findings. Without it, full context averages 0.80 against 0.77.
                  The outlier stays in the headline.
                </p>
                <p>
                  HireFlow&rsquo;s 70k tokens of code fit inside retrieval&rsquo;s 100k code budget, so this mostly tests
                  the whole law against retrieved law. Quillon is the cross-file test, and there full context won.{" "}
                  <Link href="/#evals" className="text-eu hover:underline">
                    All numbers
                  </Link>
                </p>
              </More>
            </article>

            <article className="bg-surface p-6">
              <Status done>Done &middot; 4 changes</Status>
              <h3 className="mt-2 text-[1.2rem] font-semibold tracking-[-0.01em]">One change, the whole legal picture</h3>
              <p className="mt-2 text-[0.97rem] leading-[1.6] text-quiet">
                We change one thing in HireFlow and audit both versions. Then Savant reads the law and both repos in one
                request, about 1.49M tokens, and explains what the change did.
              </p>
              <ul className="mt-4 space-y-3 text-[0.92rem] leading-[1.55]">
                {flips.slice(0, 1).map((f) => (
                  <li key={f.change}>
                    <span className="font-medium">{f.change}.</span> <span className="text-quiet">{f.effect}</span>
                  </li>
                ))}
              </ul>
              <More label="The other three">
                <ul className="space-y-3">
                  {flips.slice(1).map((f) => (
                    <li key={f.change}>
                      <span className="font-medium text-ink">{f.change}.</span> {f.effect}
                    </li>
                  ))}
                </ul>
                <p>
                  Savant also flags where the two audits disagree about code the change didn&rsquo;t touch: that is
                  run-to-run variance, not the change. Flip consistency was 0.63 for full context and 0.74 for
                  retrieval.
                </p>
              </More>
            </article>

            <article className="bg-surface p-6">
              <Status done>Done &middot; 5 test cases</Status>
              <h3 className="mt-2 text-[1.2rem] font-semibold tracking-[-0.01em]">Problems spread across files</h3>
              <p className="mt-2 text-[0.97rem] leading-[1.6] text-quiet">
                Quillon is a 776k-token codebase with 17 planted problems, each spread over two to four folders. Each
                call sends about 2.1M tokens (the code plus the whole law). Here full context won: F1 0.83 against 0.70. It found 89% of the problems;
                retrieval found 60%.
              </p>
              <More>
                <p>
                  Full context paid for it in precision, 0.79 against 0.87: it flagged 2 compliant decoys across the 5
                  cases, retrieval none. Flip consistency was 0.85 against 0.60, and 98.1% of its law quotes checked out
                  (retrieval 98.7%).
                </p>
                <p>
                  It scored higher in 4 of 5 cases, one of them nearly a tie (0.789 against 0.786). Retrieval won the case
                  that turns off staff emotion analysis, 0.80 against 0.74.
                </p>
                <p>
                  Per case, full context cost $0.27 and took 30 minutes; retrieval cost $0.08 and took 37. One run per
                  case. Cases that failed in the first run were re-run once with the same audit prompts and merged.
                </p>
              </More>
            </article>

            <article className="bg-surface p-6">
              <Status done>Done &middot; on GitHub</Status>
              <h3 className="mt-2 text-[1.2rem] font-semibold tracking-[-0.01em]">A real pull request in CI</h3>
              <p className="mt-2 text-[0.97rem] leading-[1.6] text-quiet">
                A demo PR switches on interview emotion analysis. The EU Cop check failed it with a Critical finding
                under AI Act Article 5, with evidence across four files.
              </p>
              <More>
                <p className="font-mono text-[0.8rem] [overflow-wrap:anywhere]">
                  feature-flags.ts &rarr; affect.ts &rarr; insights.ts &rarr; InterviewInsightsPanel.tsx
                </p>
                <p>
                  After the flag was switched back off, the check replied &ldquo;Addressed in 91edf28&rdquo; and raised a
                  Medium: the emotion pipeline still ships behind the flag. The PR was never merged.
                </p>
                <p>
                  The same change in incremental mode, built on the last full audit of main, took 91 seconds and
                  $0.024: Critical again, evidence across five files, every citation verified. Measured locally with the
                  same CLI the GitHub Action runs.{" "}
                  <a href={`${REPO_URL}/pull/2`} className="text-eu hover:underline">
                    See the PR
                  </a>
                </p>
              </More>
            </article>

            <article className="bg-surface p-6">
              <Status done>Done &middot; with the owner&rsquo;s permission</Status>
              <h3 className="mt-2 text-[1.2rem] font-semibold tracking-[-0.01em]">A real codebase</h3>
              <p className="mt-2 text-[0.97rem] leading-[1.6] text-quiet">
                {showcase.repo}: {fmt(showcase.firstRequest.prompt)} tokens in one request. Both runs found three
                problems. Only full context found a German employee-monitoring issue that needed the project notes, code
                in another folder and German law together.
              </p>
              <More>
                <p>
                  One repo is an example, not a benchmark.{" "}
                  <Link href="/#real-case" className="text-eu hover:underline">
                    See the finding
                  </Link>
                </p>
              </More>
            </article>

            <article className="bg-surface p-6">
              <Status done>Done &middot; 15 Dec 2026</Status>
              <h3 className="mt-2 text-[1.2rem] font-semibold tracking-[-0.01em]">A live audit in the app</h3>
              <p className="mt-2 text-[0.97rem] leading-[1.6] text-quiet">
                HireFlow, audited from the web app: 1.40M tokens a request, 17 findings (1 critical, 7 high, 9 medium)
                in 24.5 minutes for $0.25.
              </p>
              <More>
                <p>
                  Across every pass it sent 5.59M prompt tokens, 4.18M of them from cache, and Savant used 94k reasoning
                  tokens.{" "}
                  <Link href="/audits" className="text-eu hover:underline">
                    Open the app
                  </Link>
                </p>
              </More>
            </article>
          </div>
        </section>

        {/* Time and cost */}
        <section id="cost" className="mx-auto mt-28 max-w-6xl scroll-mt-24 px-5 sm:mt-32 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
            <div>
              <h2 className={cn(h2, "max-w-[12ch]")}>Time and cost</h2>
              <p className={lead}>
                A full audit takes 12&ndash;40 minutes and costs $0.20&ndash;$0.35. Most of that time is Savant
                reasoning, not reading: a retrieval run that sends under 0.2M tokens a request takes about as long.
              </p>
              <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-rule bg-rule text-[0.92rem]">
                {[
                  ["$0.20–$0.35", "a full audit"],
                  ["$0.02", "an incremental pull request audit"],
                  ["$0.10 / $0.01", "per million tokens sent, fresh / from cache"],
                  ["$0.50", "per million tokens written"],
                ].map(([v, l]) => (
                  <div key={l} className="bg-surface p-4">
                    <dt className="text-[1.1rem] font-semibold">{v}</dt>
                    <dd className="mt-0.5 leading-snug text-quiet">{l}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-[0.78rem] text-quiet">SubQ list prices.</p>
            </div>
            <div className="self-center">
              <TimeChart />
              <PullRequestSpeed />
              <More label="Why a full audit takes so long">
                <p>
                  Savant reasons before it writes, and on a 1.4M-token request that thinking is most of the wait. The
                  GitHub job allows 60 minutes.
                </p>
              </More>
            </div>
          </div>
        </section>

        {/* Grading */}
        <section id="graded" className="mx-auto mt-28 max-w-6xl scroll-mt-24 px-5 sm:mt-32 sm:px-8">
          <h2 className={cn(h2, "max-w-[16ch]")}>How we grade it</h2>
          <p className={lead}>
            The demo repos are synthetic on purpose: we wrote the problems in, so there is a right answer to score
            against. Models help, but the score never depends on a model alone.
          </p>
          <dl className="mt-10 grid gap-x-12 border-t border-rule sm:grid-cols-2">
            {grading.map((g) => (
              <div key={g.name} className="border-b border-rule py-5">
                <dt className="font-semibold">{g.name}</dt>
                <dd className="mt-1.5 max-w-[34rem] text-[0.95rem] leading-[1.6] text-quiet">{g.body}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[0.92rem]">
            <Link href="/evals" className="font-medium text-eu hover:underline">
              Eval dashboards
            </Link>
            <Link href="/evals/review" className="font-medium text-eu hover:underline">
              The review queue
            </Link>
            <a href={`${REPO_URL}/tree/main/eval`} className="font-medium text-eu hover:underline">
              Datasets and results
            </a>
          </p>
        </section>

        {/* Limits */}
        <section id="limits" className="mx-auto mt-28 max-w-6xl scroll-mt-24 px-5 pb-24 sm:mt-32 sm:px-8">
          <div className="rounded-2xl border border-rule bg-surface px-7 py-10 sm:px-12">
            <h2 className="text-[clamp(1.6rem,3vw,2.2rem)] font-bold leading-[1.1] tracking-[-0.02em]">What it doesn&rsquo;t do</h2>
            <ul className="mt-6 grid gap-4 text-[0.98rem] leading-[1.6] text-quiet sm:grid-cols-2">
              <li>It isn&rsquo;t legal advice, and no findings doesn&rsquo;t mean compliant.</li>
              <li>It covers 47 acts: EU law plus five member states. Other laws, sector rules and case law are out of scope.</li>
              <li>Savant can be wrong. Citations are checked mechanically; the legal reading is not.</li>
              <li>Each test case ran once, so small differences between runs are noise.</li>
            </ul>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

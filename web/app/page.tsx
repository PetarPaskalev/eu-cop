import Link from "next/link";

import { EvidenceChain } from "@/components/site/evidence-chain";
import { FlipTest } from "@/components/site/flip-test";
import { RealCase } from "@/components/site/real-case";
import { Mark, Wordmark } from "@/components/site/mark";
import { REPO_URL } from "@/lib/config";
import { cn } from "@/lib/utils";
import { ThemeSwitch } from "@/components/theme-switch";

const steps = [
  {
    title: "Load everything at once",
    body: "Your whole repository and the full text of every law in scope go into one cached 4M-token context on SubQ Savant. No search step decides what the model gets to see.",
  },
  {
    title: "Work out which laws apply",
    body: "An applicability profile: which countries you serve, B2B or B2C, whether minors can sign up, and your role under the AI Act. Every answer points to the file and line it came from.",
  },
  {
    title: "Write findings as evidence chains",
    body: "Each finding links the code, the reason the law applies, the exact article, what is wrong and a fix. You can follow every step back to its source.",
  },
  {
    title: "Check its own citations",
    body: "Every quote is matched against the law text and every file and line against your code before a finding is shown. In our eval, a second SubQ model, Snap, grades the reasoning.",
  },
  {
    title: "Answer follow-up questions",
    body: "Ask about any finding in chat. Follow-ups reuse the cached context, so EU Cop answers with the whole repo and the whole law still in view.",
  },
];

const euLaws: { name: string; ref: string; status: string; draft?: boolean }[] = [
  { name: "General Data Protection Regulation", ref: "Regulation (EU) 2016/679", status: "In force" },
  { name: "AI Act", ref: "Regulation (EU) 2024/1689, consolidated with the 2026 amendments in Regulation (EU) 2026/1744", status: "In force" },
  { name: "Product Liability Directive", ref: "Directive (EU) 2024/2853", status: "Applies to products placed on the market after 8 Dec 2026" },
  { name: "Product Liability Directive (old)", ref: "Directive 85/374/EEC", status: "Repealed; still applies to products placed on the market before 9 Dec 2026" },
  { name: "Digital Content Directive", ref: "Directive (EU) 2019/770", status: "In force" },
  { name: "Consumer Rights Directive", ref: "Directive 2011/83/EU", status: "In force" },
  { name: "Unfair Commercial Practices Directive", ref: "Directive 2005/29/EC", status: "In force" },
  { name: "Unfair Contract Terms Directive", ref: "Council Directive 93/13/EEC", status: "In force" },
  { name: "Digital Omnibus on data and the GDPR", ref: "COM(2025) 837", status: "Draft, not in force", draft: true },
  { name: "Digital Fairness Act", ref: "COM(2026) 1100", status: "Draft, not in force", draft: true },
];

const nationalLaws: { country: string; lang: string; code: string; laws: { name: string; note?: string; draft?: boolean }[] }[] = [
  { country: "Netherlands", lang: "Dutch", code: "nl", laws: [{ name: "Uitvoeringswet AVG (UAVG)" }, { name: "Uitvoeringswet AI-verordening", note: "Consultation draft", draft: true }] },
  { country: "Germany", lang: "German", code: "de", laws: [{ name: "Bundesdatenschutzgesetz (BDSG)" }, { name: "KI-Marktüberwachungsgesetz (KI-MIG)", note: "In force since 29 Jul 2026" }] },
  { country: "France", lang: "French", code: "fr", laws: [{ name: "Loi n° 78-17 Informatique et Libertés" }] },
  { country: "Belgium", lang: "Dutch text", code: "nl", laws: [{ name: "Wet van 30 juli 2018 betreffende de bescherming van natuurlijke personen" }] },
  { country: "Bulgaria", lang: "Bulgarian", code: "bg", laws: [{ name: "Закон за защита на личните данни (ЗЗЛД)", note: "Consolidated by us; Bulgaria publishes no official consolidated text" }] },
];

/** HireFlow experiment, 15 Dec 2026 (eval/results/2026-12-15-summary.md): means over 5 test cases, n = 1 each. */
const results: { label: string; full: string; rag: string; better?: "full" | "rag" }[] = [
  { label: "F1 against the answer key", full: "0.68", rag: "0.75", better: "rag" },
  { label: "Precision", full: "0.82", rag: "0.79", better: "full" },
  { label: "Recall", full: "0.71", rag: "0.74", better: "rag" },
  { label: "Flip consistency", full: "0.63", rag: "0.74", better: "rag" },
  { label: "Law quotes verified", full: "100%", rag: "98.3%", better: "full" },
  { label: "Decoys flagged", full: "0", rag: "0" },
  { label: "Tokens sent per case, all passes", full: "5.87M", rag: "0.66M" },
  { label: "Cost per case", full: "$0.23", rag: "$0.07", better: "rag" },
];

export default function Home() {
  return (
    <div className="paper-grid flex min-h-full flex-col text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-rule/70 bg-paper/85 backdrop-blur">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <a href="#top" aria-label="EU Cop home">
            <Wordmark />
          </a>
          <ul className="hidden items-center gap-8 text-[0.95rem] text-quiet md:flex">
            <li><a className="hover:text-ink" href="#how">How it works</a></li>
            <li><a className="hover:text-ink" href="#run">Where it runs</a></li>
            <li><a className="hover:text-ink" href="#laws">Laws</a></li>
            <li><a className="hover:text-ink" href="#evals">Evals</a></li>
            <li><a className="hover:text-ink" href={REPO_URL}>GitHub</a></li>
            <li><Link className="font-medium text-eu hover:underline" href="/audits">App preview</Link></li>
          </ul>
          <div className="flex items-center gap-3">
            <ThemeSwitch className="hidden sm:inline-flex" />
            <span className="inline-flex items-center gap-2 rounded-full border border-rule bg-surface px-3 py-1 text-[0.85rem] text-quiet">
              <span aria-hidden className="size-1.5 rounded-full bg-gold ring-2 ring-gold/30" />
              In development
            </span>
          </div>
        </nav>
      </header>

      <main id="main" className="flex-1">
        {/* Hero */}
        <section id="top" className="mx-auto max-w-6xl px-5 pt-16 sm:px-8 sm:pt-24">
          <h1 className="max-w-[14ch] text-[clamp(2.9rem,7vw,5.6rem)] font-extrabold leading-[0.95] tracking-[-0.045em]">
            Your code, read against EU law.
          </h1>
          <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,34rem)_1fr] lg:items-end">
            <p className="text-[1.15rem] leading-[1.6] text-quiet">
              EU Cop is a compliance auditor we&rsquo;re building on SubQ Savant.
              It puts your whole repository and the full text of EU and national
              law into one 4M-token context, then shows you the line of code, the
              article it touches and how to fix it.
            </p>
            <div className="flex flex-wrap gap-3 lg:justify-end">
              <a
                href="#how"
                className="inline-flex h-11 items-center rounded-lg bg-eu px-5 text-[0.98rem] font-medium text-white transition-colors hover:bg-eu-deep"
              >
                See how it works
              </a>
              <a
                href="#laws"
                className="inline-flex h-11 items-center rounded-lg border border-rule bg-surface px-5 text-[0.98rem] font-medium text-ink transition-colors hover:border-eu/40"
              >
                Check the laws in scope
              </a>
            </div>
          </div>

          <div className="mt-16 sm:mt-20">
            <EvidenceChain />
          </div>
        </section>

        {/* One read */}
        <section className="mx-auto mt-28 max-w-6xl px-5 sm:mt-36 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
            <div>
              <h2 className="text-[clamp(2rem,4vw,3rem)] font-bold leading-[1.05] tracking-[-0.03em]">
                One SubQ Savant read, not a handful of search results
              </h2>
              <p className="mt-5 max-w-[34rem] text-[1.05rem] leading-[1.65] text-quiet">
                Tools built on retrieval show the model the passages a search
                returned. Compliance problems hide in the gaps between them: a
                locale file, a sign-up form and Article 8 of the GDPR are three
                different places.
              </p>
              <p className="mt-4 max-w-[34rem] text-[1.05rem] leading-[1.65] text-quiet">
                SubQ Savant takes up to 4 million tokens in a single request, so
                EU Cop sends all of it at once and the model can connect them.{" "}
                <a href="#real-case" className="font-medium text-eu underline-offset-4 hover:underline">
                  See it on a real codebase
                </a>
                .
              </p>
            </div>

            <div className="space-y-8 self-center">
              <div>
                <p className="text-[0.9rem] text-quiet">Retrieval: what the search returned</p>
                <div className="mt-3 flex h-12 items-stretch gap-1.5" aria-hidden="true">
                  {[0.6, 0, 0.3, 0, 0, 0.9, 0, 0.4, 0, 0, 0.7, 0, 0.2, 0].map((v, i) => (
                    <span
                      key={i}
                      className="flex-1 rounded-[3px] border border-dashed border-rule"
                      style={{ background: v ? `rgb(0 51 153 / ${0.12 + v * 0.25})` : "transparent" }}
                    />
                  ))}
                </div>
              </div>
              <div>
                <p className="text-[0.9rem] text-quiet">EU Cop: every file and every article, at once</p>
                <div className="mt-3 flex h-12 overflow-hidden rounded-[4px]" aria-hidden="true">
                  <span className="flex flex-[3] items-center bg-eu px-4 text-[0.85rem] font-medium text-white">
                    Your repository
                  </span>
                  <span className="flex flex-[4] items-center bg-eu-deep px-4 text-[0.85rem] font-medium text-white">
                    EU and national law
                  </span>
                  <span className="w-1.5 bg-gold" />
                </div>
              </div>
              <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-rule bg-rule text-[0.85rem]">
                {[
                  ["4M tokens", "per request"],
                  ["$0.01", "per million cached tokens, so follow-ups cost almost nothing"],
                  ["92.6%", "on RULER at 4M tokens"],
                ].map(([v, l]) => (
                  <div key={v} className="bg-surface p-3">
                    <dt className="text-[1.05rem] font-semibold text-eu">{v}</dt>
                    <dd className="mt-0.5 leading-snug text-quiet">{l}</dd>
                  </div>
                ))}
              </dl>
              <p className="text-[0.78rem] text-quiet">Figures from SubQ&rsquo;s Savant announcement, 2 Dec 2026.</p>
            </div>
          </div>
        </section>

        <RealCase />

        {/* How it works */}
        <section id="how" className="mx-auto mt-28 max-w-6xl scroll-mt-24 px-5 sm:mt-36 sm:px-8">
          <h2 className="max-w-[18ch] text-[clamp(2rem,4vw,3rem)] font-bold leading-[1.05] tracking-[-0.03em]">
            How an audit runs
          </h2>
          <ol className="mt-12 border-t border-rule">
            {steps.map((s, i) => (
              <li
                key={s.title}
                className="grid gap-2 border-b border-rule py-7 sm:grid-cols-[4rem_minmax(0,18rem)_minmax(0,1fr)] sm:gap-8"
              >
                <span className="text-[1.6rem] font-bold tabular-nums leading-none text-eu">
                  {i + 1}
                </span>
                <h3 className="text-[1.15rem] font-semibold leading-snug tracking-[-0.01em]">
                  {s.title}
                </h3>
                <p className="max-w-[40rem] text-[1rem] leading-[1.65] text-quiet">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Where it runs */}
        <section id="run" className="mx-auto mt-28 max-w-6xl scroll-mt-24 px-5 sm:mt-36 sm:px-8">
          <h2 className="max-w-[20ch] text-[clamp(2rem,4vw,3rem)] font-bold leading-[1.05] tracking-[-0.03em]">
            On every pull request, and in chat
          </h2>
          <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:gap-12">
            <div>
              <p className="max-w-[36rem] text-[1.05rem] leading-[1.65] text-quiet">
                As a GitHub Actions check, EU Cop will comment on the lines a pull
                request changes and file code-scanning alerts in SARIF.
              </p>
              <div className="mt-6 overflow-hidden rounded-xl border border-rule bg-surface">
                <div className="flex items-center gap-3 border-b border-rule bg-surface-2 px-4 py-3 text-[0.9rem]">
                  <Mark className="h-5" />
                  <span className="font-semibold">eu-cop</span>
                  <span className="text-quiet">commented on app/signup/actions.ts, line 16</span>
                </div>
                <div className="space-y-3 px-5 py-4 text-[0.95rem] leading-relaxed">
                  <p className="font-semibold">Accommodation needs leave the app through analytics</p>
                  <p className="text-quiet">
                    <span className="font-mono text-[0.85rem] text-ink">form.accommodationNeeds</span>{" "}
                    is disability information, which GDPR Article 9(1) treats as
                    health data. None of the Article 9(2) exceptions shows up in
                    this repository.
                  </p>
                  <pre className="overflow-x-auto rounded-lg bg-paper px-4 py-3 font-mono text-[0.8rem] leading-[1.7]">
                    <span className="text-violation">{"-    needs: form.accommodationNeeds,"}</span>
                  </pre>
                </div>
              </div>
            </div>

            <div>
              <p className="text-[1.05rem] leading-[1.65] text-quiet">
                As a chat agent over the same audit, it answers questions with the
                evidence attached, and proposes changes only as cards you approve.
              </p>
              <div className="mt-6 space-y-3 text-[0.95rem] leading-relaxed">
                <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-eu px-4 py-3 text-white">
                  Does the AI Act apply to our CV ranking?
                </p>
                <div className="max-w-[92%] rounded-2xl rounded-bl-md border border-rule bg-surface px-4 py-3">
                  <p>
                    Likely yes, as high-risk. Annex III, point 4(a) covers AI
                    systems used to filter job applications and evaluate
                    candidates.
                  </p>
                  <p className="mt-2 text-[0.85rem] text-quiet">
                    Evidence: services/ranking/score.ts, lines 8&ndash;41
                  </p>
                </div>
              </div>
              <p className="mt-4 text-[0.85rem] text-quiet">Illustrations of planned output.</p>
            </div>
          </div>
        </section>

        {/* Flip test */}
        <section className="mx-auto mt-28 max-w-6xl px-5 sm:mt-36 sm:px-8">
          <h2 className="max-w-[20ch] text-[clamp(2rem,4vw,3rem)] font-bold leading-[1.05] tracking-[-0.03em]">
            Change one line, and the legal picture changes
          </h2>
          <p className="mt-5 max-w-[40rem] text-[1.05rem] leading-[1.65] text-quiet">
            The GDPR lets each country set the age at which a child can consent
            to an online service alone, from 13 to 16. Try lowering HireFlow&rsquo;s
            sign-up age and see where it stops working. The ages and articles
            come from the law texts EU Cop reads.
          </p>
          <div className="mt-10">
            <FlipTest />
          </div>
        </section>

        {/* Laws */}
        <section id="laws" className="mx-auto mt-28 max-w-6xl scroll-mt-24 px-5 sm:mt-36 sm:px-8">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
            <h2 className="max-w-[16ch] text-[clamp(2rem,4vw,3rem)] font-bold leading-[1.05] tracking-[-0.03em]">
              The law it reads, in the original
            </h2>
            <p className="max-w-[34rem] text-[1.05rem] leading-[1.65] text-quiet">
              Official texts in five languages: English for EU law, and Dutch,
              German, French and Bulgarian for national law. Drafts are marked
              and never treated as law in force.
            </p>
          </div>

          <div className="mt-12 overflow-hidden rounded-xl border border-rule bg-surface">
            <table className="block w-full border-collapse text-left text-[0.95rem] sm:table">
              <caption className="sr-only">EU laws in scope</caption>
              <thead className="hidden sm:table-header-group">
                <tr className="border-b border-rule bg-surface-2 text-[0.85rem] text-quiet">
                  <th scope="col" className="px-5 py-3 font-normal">EU law</th>
                  <th scope="col" className="px-5 py-3 font-normal">Reference</th>
                  <th scope="col" className="px-5 py-3 font-normal">Status</th>
                </tr>
              </thead>
              <tbody className="block sm:table-row-group">
                {euLaws.map((l) => (
                  <tr key={l.ref} className="block border-b border-rule/70 px-5 py-3.5 align-top last:border-0 sm:table-row sm:p-0">
                    <th scope="row" className="block font-medium sm:table-cell sm:px-5 sm:py-3.5">{l.name}</th>
                    <td className="law-quote block text-[1rem] sm:table-cell sm:px-5 sm:py-3.5">{l.ref}</td>
                    <td className="mt-1.5 block sm:mt-0 sm:table-cell sm:px-5 sm:py-3.5">
                      {l.draft ? (
                        <span className="rounded-full border border-gold bg-gold/15 px-2.5 py-0.5 text-[0.85rem] font-medium">
                          {l.status}
                        </span>
                      ) : (
                        <span className="text-quiet">{l.status}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-8 grid gap-px overflow-hidden rounded-xl border border-rule bg-rule sm:grid-cols-2 lg:grid-cols-5">
            {nationalLaws.map((c) => (
              <div key={c.country} className="bg-surface p-5">
                <p className="font-semibold">{c.country}</p>
                <p className="text-[0.85rem] text-quiet">{c.lang}</p>
                <ul className="mt-3 space-y-2.5">
                  {c.laws.map((l) => (
                    <li key={l.name} lang={c.code} className="law-quote hyphens-auto text-[0.98rem] leading-snug [overflow-wrap:anywhere]">
                      {l.name}
                      {l.note && (
                        <span
                          className={
                            l.draft
                              ? "mt-1 block w-fit rounded-full border border-gold bg-gold/15 px-2 py-0.5 font-sans text-[0.78rem] font-medium"
                              : "mt-1 block font-sans text-[0.8rem] text-quiet"
                          }
                        >
                          {l.note}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Evals */}
        <section id="evals" className="mx-auto mt-28 max-w-6xl scroll-mt-24 px-5 sm:mt-36 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
            <div>
              <h2 className="max-w-[14ch] text-[clamp(2rem,4vw,3rem)] font-bold leading-[1.05] tracking-[-0.03em]">
                Graded, not taken on trust
              </h2>
              <p className="mt-5 max-w-[34rem] text-[1.05rem] leading-[1.65] text-quiet">
                HireFlow, our demo app, has planted problems and an answer key.
                Every run is traced with its tokens, cache hits, latency and
                cost, scored against that key and compared with a retrieval
                baseline. People review the reasoning to keep the judge model
                honest.
              </p>
            </div>
            <div className="self-center rounded-xl border border-rule bg-surface">
              <p className="border-b border-rule px-5 py-3 text-[0.85rem] text-quiet">
                HireFlow, 5 test cases, one run each. Better value in bold.
              </p>
              <table className="w-full border-collapse text-[0.95rem]">
                <thead>
                  <tr className="border-b border-rule text-left text-[0.85rem] text-quiet">
                    <th scope="col" className="px-5 py-3 font-normal">Mean per case</th>
                    <th scope="col" className="w-28 px-3 py-3 text-right font-normal">Full context</th>
                    <th scope="col" className="w-24 py-3 pl-3 pr-5 text-right font-normal">RAG</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r) => (
                    <tr key={r.label} className="border-b border-rule/70 last:border-0">
                      <th scope="row" className="px-5 py-2.5 text-left font-normal">
                        {r.label}
                      </th>
                      <td className={cn("px-3 py-2.5 text-right", r.better === "full" ? "font-semibold" : "text-quiet")}>{r.full}</td>
                      <td className={cn("py-2.5 pl-3 pr-5 text-right", r.better === "rag" ? "font-semibold" : "text-quiet")}>{r.rag}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="space-y-2 border-t border-rule px-5 py-4 text-[0.85rem] leading-[1.55] text-quiet">
                <p>
                  <span className="font-medium text-ink">RAG is ahead overall on HireFlow.</span> One full-context case is
                  an outlier with 2 findings; without it, full context averages 0.80 against 0.77 and leads on 3 of 5.
                  The outlier stays in the headline.
                </p>
                <p>
                  HireFlow&apos;s 70k tokens of code fit inside RAG&apos;s 100k code budget, so this mostly tests whole law
                  against retrieved law. Quillon, 776k tokens of code with 17 issues that span files, is the cross-file
                  test. Its results are pending.
                </p>
                <a href={`${REPO_URL}/blob/main/eval/results/2026-12-15-summary.md`} className="inline-block text-eu hover:underline">
                  Full results
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Closing */}
        <section className="mx-auto mt-28 max-w-6xl px-5 pb-24 sm:mt-36 sm:px-8">
          <div className="relative overflow-hidden rounded-2xl bg-eu px-7 py-14 text-white sm:px-14 sm:py-20">
            <Mark className="absolute -right-6 -bottom-10 h-56 opacity-15 sm:h-72" />
            <h2 className="relative max-w-[18ch] text-[clamp(2rem,4.6vw,3.4rem)] font-bold leading-[1.02] tracking-[-0.03em]">
              Built for the SubQ Contextmaxxing competition
            </h2>
            <p className="relative mt-5 max-w-[36rem] text-[1.05rem] leading-[1.65] text-white/80">
              EU Cop runs on SubQ Savant and its 4M-token context. The code is
              open under the MIT license; the first real audit and the HireFlow
              results are above, and Quillon&apos;s land here when its runs finish.
            </p>
            <a
              href={REPO_URL}
              className="relative mt-8 inline-flex h-11 items-center rounded-lg bg-surface px-5 text-[0.98rem] font-medium text-eu transition-colors hover:bg-gold hover:text-ink"
            >
              Read the code on GitHub
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-rule bg-surface/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-[0.85rem] text-quiet sm:px-8 md:flex-row md:items-center md:justify-between">
          <Wordmark className="opacity-80" />
          <p className="max-w-[46rem] leading-relaxed">
            EU Cop gives information, not legal advice. It isn&rsquo;t affiliated
            with the European Union or its institutions. Draft laws are labelled
            as drafts.
          </p>
        </div>
      </footer>
    </div>
  );
}

import { REPO_URL } from "@/lib/config";
import { showcase } from "@/lib/showcase";

const m = (n: number) => `${(n / 1_000_000).toFixed(2)}M`;
const mins = (n: number) => `${Math.round(n)} min`;

/** Landing: EU Cop on a real repo, whole context vs retrieved excerpts, reported as it came out. */
export function RealCase() {
  const { full, rag, overlap, highlight: h, firstRequest } = showcase;
  const rows: [string, string, string][] = [
    ["In one SubQ request", `${m(firstRequest.prompt)} tokens`, `${m(rag.contextTokens)} tokens`],
    ["Findings, all verified", String(full.verified), String(rag.verified)],
    ["Found by both", String(overlap.both.length), String(overlap.both.length)],
    ["Found only by this run", "1", "1"],
    ["Cost", `$${full.costUsd.toFixed(2)}`, `$${rag.costUsd.toFixed(2)}`],
    ["Time", mins(full.minutes), mins(rag.minutes)],
  ];

  return (
    <section id="real-case" className="mx-auto mt-28 max-w-6xl scroll-mt-24 px-5 sm:mt-36 sm:px-8">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
        <div>
          <h2 className="max-w-[16ch] text-[clamp(2rem,4vw,3rem)] font-bold leading-[1.05] tracking-[-0.03em]">
            Tested on a real codebase
          </h2>
          <p className="mt-5 max-w-[34rem] text-[1.05rem] leading-[1.65] text-quiet">
            {showcase.repo} is {showcase.what}. We audited it twice with the same model, prompts and checks: once
            with the whole repo and the law in one request, once with only the excerpts a search returned.
          </p>
          <p className="mt-4 max-w-[34rem] text-[1.05rem] leading-[1.65] text-quiet">
            Both found three problems, and every quote and line checked out. Two were the same. Retrieval alone found
            evaluation traces kept where deletion can&rsquo;t reach them. Full context alone found the one below: it
            took a German office named in the project notes, a function in another folder, and German law.
          </p>
          <p className="mt-4 max-w-[34rem] text-[0.95rem] leading-[1.6] text-quiet">
            One repo is an example, not a benchmark. The scored comparison runs on{" "}
            <a href="#evals" className="font-medium text-eu underline-offset-4 hover:underline">
              HireFlow
            </a>
            , where the answer key is known.{" "}
            <a href={`${REPO_URL}/blob/main/docs/real-case.md`} className="font-medium text-eu underline-offset-4 hover:underline">
              Full write-up
            </a>
            , with how to rerun both.
          </p>
        </div>

        <div className="self-center overflow-hidden rounded-xl border border-rule bg-surface">
          <table className="w-full text-left text-[0.95rem]">
            <thead>
              <tr className="border-b border-rule text-[0.85rem] text-quiet">
                <th scope="col" className="px-5 py-3 font-normal">
                  <span className="sr-only">Measure</span>
                </th>
                <th scope="col" className="px-5 py-3 text-right font-medium text-eu">
                  Full context
                </th>
                <th scope="col" className="px-5 py-3 text-right font-normal">
                  RAG baseline
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, a, b]) => (
                <tr key={label} className="border-b border-rule/70 last:border-0">
                  <th scope="row" className="px-5 py-2.5 font-normal">
                    {label}
                  </th>
                  <td className="px-5 py-2.5 text-right font-semibold tabular-nums">{a}</td>
                  <td className="px-5 py-2.5 text-right tabular-nums text-quiet">{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="border-t border-rule px-5 py-3">
            <div className="flex h-2.5 overflow-hidden rounded-full bg-eu/10" aria-hidden>
              <span className="h-full bg-eu" style={{ width: `${(full.codeTokens / 4_000_000) * 100}%` }} />
              <span className="h-full bg-gold" style={{ width: `${(full.lawTokens / 4_000_000) * 100}%` }} />
            </div>
            <p className="mt-2 text-[0.8rem] leading-snug text-quiet">
              Full context: {m(full.codeTokens)} of code and {m(full.lawTokens)} of law in SubQ Savant&rsquo;s 4M
              window. The law was paid for once: {m(firstRequest.cached)} of the first request&rsquo;s{" "}
              {m(firstRequest.prompt)} tokens came from SubQ&rsquo;s cache, left by an audit of another repo.
            </p>
          </div>
        </div>
      </div>

      <figure className="mt-10 overflow-hidden rounded-xl border border-rule bg-surface">
        <figcaption className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-rule px-5 py-3 text-[0.9rem]">
          <span className="font-medium">{h.title}</span>
          <span className="text-quiet">
            Only full context found this. Low severity, {Math.round(h.confidence * 100)}% confidence.
          </span>
        </figcaption>
        <div className="grid gap-px bg-rule lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <ol className="bg-surface py-2">
            {h.evidence.map((e) => (
              <li key={`${e.file}:${e.line}`} className="px-5 py-2">
                <span className="flex flex-wrap items-baseline justify-between gap-x-3 font-mono text-[0.75rem] text-quiet">
                  <span className="[overflow-wrap:anywhere]">
                    {e.file}:{e.line}
                  </span>
                  <span className="font-sans text-eu">{e.why}</span>
                </span>
                <code className="mt-0.5 block font-mono text-[0.85rem] [overflow-wrap:anywhere]">{e.snippet}</code>
              </li>
            ))}
          </ol>
          <div className="space-y-4 bg-surface px-5 py-4">
            {h.laws.map((l) => (
              <div key={l.ref}>
                <p className="text-[0.85rem] font-medium text-eu">
                  <a href={l.url} className="underline-offset-4 hover:underline">
                    {l.ref}
                  </a>
                </p>
                <blockquote lang={l.lang} className="law-quote mt-1 font-law text-[0.92rem] leading-relaxed">
                  &ldquo;{l.quote}&hellip;&rdquo;
                </blockquote>
              </div>
            ))}
            <p className="text-[0.9rem] leading-relaxed">{h.finding}</p>
          </div>
        </div>
        <p className="border-t border-rule px-5 py-2.5 text-[0.78rem] text-quiet">
          Real output, shown with the repo owner&rsquo;s permission. Quotes and lines were checked against the law text
          and the code. Not legal advice.
        </p>
      </figure>
    </section>
  );
}

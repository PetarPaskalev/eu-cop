"use client";

import { useRef } from "react";
import { useReducedMotion } from "motion/react";
import { Check } from "lucide-react";

import { AnimatedBeam } from "@/components/ui/animated-beam";

const code: { n: number; text: React.ReactNode; flagged?: boolean }[] = [
  { n: 12, text: <><K>export async function</K> signup(form: Form) {"{"}</> },
  { n: 13, text: <>  <K>const</K> c = <K>await</K> db.candidates.create(form);</> },
  { n: 14, text: <>  analytics.track(<S>&quot;signup&quot;</S>, {"{"}</> },
  { n: 15, text: <>    email: c.email,</> },
  { n: 16, text: <>    needs: form.accommodationNeeds,</>, flagged: true },
  { n: 17, text: <>  {"}"});</> },
  { n: 18, text: <>  <K>return</K> redirect(<S>&quot;/jobs&quot;</S>);</> },
  { n: 19, text: <>{"}"}</> },
];

function K({ children }: { children: React.ReactNode }) {
  return <span className="text-eu">{children}</span>;
}
function S({ children }: { children: React.ReactNode }) {
  return <span className="text-[#0B6E4F]">{children}</span>;
}

export function EvidenceChain() {
  const container = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const finding = useRef<HTMLDivElement>(null);
  const article = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  const beam = {
    containerRef: container,
    pathColor: "#003399",
    pathOpacity: 0.18,
    pathWidth: 2,
    gradientStartColor: "#003399",
    gradientStopColor: "#FFCC00",
    duration: reduce ? 0.01 : 4,
    repeat: reduce ? 0 : Infinity,
    className: "z-0",
  };

  return (
    <figure className="m-0">
      <div
        ref={container}
        className="relative grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.95fr)_minmax(0,1fr)] lg:gap-12"
      >
        {/* Code */}
        <div className="relative z-10 self-start overflow-hidden rounded-xl border border-rule bg-white shadow-[0_1px_0_rgb(14_27_61/0.04),0_12px_32px_-18px_rgb(0_36_107/0.35)]">
          <div className="flex items-center justify-between border-b border-rule px-4 py-2.5 text-[0.8rem] text-quiet">
            <span className="font-mono">app/signup/actions.ts</span>
            <span>HireFlow</span>
          </div>
          <pre className="overflow-x-auto py-3 font-mono text-[0.8rem] leading-[1.75] text-ink">
            {code.map((l) => (
              <div
                key={l.n}
                className={
                  l.flagged
                    ? "relative bg-[#C8102E0D] before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-violation"
                    : undefined
                }
              >
                <span className="inline-block w-10 select-none pr-3 text-right text-quiet/60">
                  {l.n}
                </span>
                {l.flagged ? (
                  <span>
                    {"    "}
                    <span ref={line} className="violation">
                      needs: form.accommodationNeeds
                    </span>
                    ,
                  </span>
                ) : (
                  <span className="whitespace-pre">{l.text}</span>
                )}
              </div>
            ))}
          </pre>
        </div>

        {/* Finding */}
        <div
          ref={finding}
          className="relative z-10 self-center rounded-xl border border-rule bg-white p-5 shadow-[0_12px_32px_-18px_rgb(0_36_107/0.35)]"
        >
          <div className="flex items-center justify-between text-[0.8rem]">
            <span className="tabular-nums text-quiet">Finding F-003</span>
            <span className="rounded-full bg-[#C8102E14] px-2.5 py-0.5 font-medium text-violation">
              High
            </span>
          </div>
          <p className="mt-3 text-[1.05rem] font-semibold leading-snug tracking-[-0.01em] text-ink">
            Candidates&rsquo; accommodation needs are sent to analytics
          </p>
          <dl className="mt-4 space-y-3 text-[0.875rem] leading-relaxed">
            <div>
              <dt className="text-quiet">Why it applies</dt>
              <dd className="text-ink">
                Disability information is health data, and sign-up is open to
                candidates in the EU (locales/nl.json, locales/de.json).
              </dd>
            </div>
            <div>
              <dt className="text-quiet">Fix</dt>
              <dd className="text-ink">
                Drop the field from the event. Keep accommodation needs out of
                analytics.
              </dd>
            </div>
          </dl>
          <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-rule pt-3 text-[0.8rem] text-quiet">
            <li className="inline-flex items-center gap-1.5">
              <Check className="size-3.5 text-eu" aria-hidden /> Quote matches the law
            </li>
            <li className="inline-flex items-center gap-1.5">
              <Check className="size-3.5 text-eu" aria-hidden /> Lines exist in the code
            </li>
          </ul>
        </div>

        {/* Law */}
        <div
          ref={article}
          className="relative z-10 self-start rounded-xl border border-rule bg-[#FBFCFE] p-6 lg:mt-6"
        >
          <p className="text-[0.8rem] text-quiet">Regulation (EU) 2016/679, GDPR</p>
          <p className="law-quote mt-1 text-[1.35rem] font-semibold text-ink">Article 9(1)</p>
          <blockquote className="law-quote mt-3 text-[1.02rem] leading-[1.6] text-ink">
            &ldquo;Processing of personal data revealing racial or ethnic origin,
            political opinions, religious or philosophical beliefs, or trade
            union membership, and the processing of genetic data, biometric data
            for the purpose of uniquely identifying a natural person,{" "}
            <mark className="bg-transparent text-eu underline decoration-eu decoration-2 underline-offset-4">
              data concerning health
            </mark>{" "}
            or data concerning a natural person&rsquo;s sex life or sexual
            orientation shall be prohibited.&rdquo;
          </blockquote>
          <p className="mt-4 border-t border-rule pt-3 text-[0.85rem] leading-relaxed text-quiet">
            Article 83(5)(a): fines up to 20&nbsp;000&nbsp;000&nbsp;EUR or 4&nbsp;% of
            total worldwide annual turnover, whichever is higher.
          </p>
        </div>

        <AnimatedBeam {...beam} fromRef={line} toRef={finding} />
        <AnimatedBeam {...beam} fromRef={finding} toRef={article} delay={reduce ? 0 : 0.6} />
      </div>
      <figcaption className="mt-5 text-[0.85rem] text-quiet">
        An illustration of planned output on HireFlow, our demo hiring app.
        EU Cop is in development, and nothing on this page is legal advice.
      </figcaption>
    </figure>
  );
}

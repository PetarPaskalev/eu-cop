"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";

import { JudgeTag } from "@/components/app/metrics";
import { CodeBlock, ErrorNote, LawQuote, Loading, More, PageHeader, SeverityPill } from "@/components/app/ui";
import { postAnnotation, useAnnotationQueue } from "@/lib/api";
import { cn } from "@/lib/utils";

const rubric = [
  { key: "evidence", label: "Evidence" },
  { key: "applicability", label: "Applies" },
  { key: "provision_fit", label: "Law fits" },
  { key: "fix", label: "Fix" },
] as const;

type Verdict = { agree: boolean | null; judgeAgreed: boolean };

export default function ReviewPage() {
  const { data, error, isLoading } = useAnnotationQueue();
  const [index, setIndex] = useState(0);
  const [verdicts, setVerdicts] = useState<Verdict[]>([]);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);

  if (error) return <ErrorNote error={error} />;
  if (isLoading || !data) return <Loading />;

  const item = data[index];
  const decided = verdicts.filter((v) => v.agree !== null);
  const matched = decided.filter((v) => v.agree === v.judgeAgreed).length;

  async function submit(agree: boolean | null) {
    if (!item) return;
    setSaving(true);
    await postAnnotation({ item_id: item.id, agree, rubric: scores, comment });
    // The judge "agrees" a finding is real when it gives it at least even odds.
    setVerdicts((v) => [...v, { agree, judgeAgreed: (item.judge?.real_issue ?? 0) >= 0.5 }]);
    setScores({});
    setComment("");
    setSaving(false);
    setIndex((i) => i + 1);
  }

  return (
    <>
      <PageHeader title="Grade the judge" back={{ href: "/evals", label: "Experiments" }}>
        <span className="flex items-center gap-2 text-[0.85rem] text-quiet">
          {decided.length > 0 && (
            <span>
              You and the judge agree on {matched} of {decided.length}
            </span>
          )}
          <span className="tabular-nums">
            {Math.min(index + 1, data.length)} of {data.length}
          </span>
        </span>
      </PageHeader>

      {!item ? (
        <div className="mx-auto mt-20 max-w-sm text-center">
          <p className="text-[1.1rem] font-semibold">Queue done</p>
          <p className="mt-1 text-[0.9rem] text-quiet">
            You and the judge agreed on {matched} of {decided.length}. New findings show up here after the next run.
          </p>
        </div>
      ) : (
        <div className="mx-auto max-w-2xl p-6">
          <article className="overflow-hidden rounded-xl border border-rule bg-surface shadow-[0_14px_36px_-22px_rgb(0_36_107/0.45)]">
            <div className="space-y-3 p-5">
              <div className="flex items-center gap-2">
                <SeverityPill s={item.finding.severity} />
                <span className="text-[0.8rem] tabular-nums text-quiet">{item.finding.id}</span>
              </div>
              <h2 className="text-[1.15rem] font-semibold leading-snug">{item.finding.title}</h2>
              <p className="text-[0.9rem]">{item.finding.chain.finding}</p>
              <More label="Evidence and law">
                <div className="space-y-2">
                  {item.finding.chain.evidence.map((e, i) => (
                    <CodeBlock key={i} ev={e} />
                  ))}
                  {item.finding.chain.provisions.map((p, i) => (
                    <LawQuote key={i} p={p} />
                  ))}
                </div>
              </More>
            </div>

            <div className="border-t border-rule bg-surface-2 p-5">
              <div className="grid grid-cols-[6rem_repeat(5,2.25rem)_auto] items-center gap-y-2 text-[0.85rem]">
                <span />
                {[1, 2, 3, 4, 5].map((n) => (
                  <span key={n} className="text-center text-[0.75rem] text-quiet">
                    {n}
                  </span>
                ))}
                <span className="pl-3 text-[0.75rem] text-quiet">
                  {item.judge ? (
                    <span className="inline-flex items-center gap-1">
                      Judge <JudgeTag model={item.judge.model} self={item.judge.self_judge} />
                    </span>
                  ) : (
                    "Not judged yet"
                  )}
                </span>
                {rubric.map((r) => (
                  <div key={r.key} className="contents" role="radiogroup" aria-label={r.label}>
                    <span>{r.label}</span>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        role="radio"
                        aria-checked={scores[r.key] === n}
                        aria-label={`${r.label} ${n}`}
                        onClick={() => setScores((s) => ({ ...s, [r.key]: n }))}
                        className={cn(
                          "mx-auto grid size-7 place-items-center rounded-full border text-[0.78rem]",
                          scores[r.key] === n ? "border-eu bg-eu text-white" : "border-rule bg-surface hover:border-eu/40",
                          item.judge?.[r.key] === n && scores[r.key] !== n && "ring-2 ring-gold/70"
                        )}
                      >
                        {n}
                      </button>
                    ))}
                    <span className="pl-3 tabular-nums text-quiet">{item.judge?.[r.key] ?? "–"}</span>
                  </div>
                ))}
              </div>
              {item.judge && <p className="mt-3 text-[0.82rem] text-quiet">Judge: {item.judge.comment}</p>}
              <label htmlFor="comment" className="sr-only">
                Comment
              </label>
              <textarea
                id="comment"
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Why? (optional)"
                className="mt-3 block w-full resize-none rounded-lg border border-rule bg-surface px-3 py-2 text-[0.88rem] outline-none focus:border-eu/50"
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-rule px-4 py-3">
              <button
                disabled={saving}
                onClick={() => submit(false)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rule px-3.5 py-1.5 text-[0.88rem] font-medium hover:border-violation/40 hover:text-violation"
              >
                <X className="size-4" aria-hidden /> Disagree
              </button>
              <button
                disabled={saving}
                onClick={() => submit(null)}
                className="rounded-lg px-3 py-1.5 text-[0.88rem] font-medium text-quiet hover:bg-paper hover:text-ink"
              >
                Unsure
              </button>
              <button
                disabled={saving}
                onClick={() => submit(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-eu px-3.5 py-1.5 text-[0.88rem] font-medium text-white hover:bg-eu-deep"
              >
                <Check className="size-4" aria-hidden /> Agree
              </button>
            </div>
          </article>
        </div>
      )}
    </>
  );
}

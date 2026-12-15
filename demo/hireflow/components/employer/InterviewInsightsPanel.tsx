import type { InterviewInsights } from "@/lib/ai/interview/insights";

const LABELS: Record<string, string> = {
  enthusiasm: "Enthusiasm",
  confidence: "Confidence",
  nervousness: "Nervousness",
  stress: "Stress",
  boredom: "Boredom",
};

export function InterviewInsightsPanel({ insights }: { insights: InterviewInsights | null }) {
  if (!insights) return <p className="text-sm text-slate-500">Insights are being generated…</p>;
  return (
    <section className="space-y-6">
      {insights.affect && (
        <div>
          <h3 className="font-semibold">Engagement &amp; emotion signals</h3>
          <p className="text-3xl font-bold">{insights.affect.engagementScore}<span className="text-base text-slate-500">/100</span></p>
          <ul className="mt-2 grid grid-cols-2 gap-2 text-sm">
            {Object.entries(insights.affect.summary).map(([k, v]) => (
              <li key={k} className="flex justify-between rounded bg-slate-50 px-2 py-1">
                <span>{LABELS[k] ?? k}</span><span>{Math.round(v * 100)}%</span>
              </li>
            ))}
          </ul>
          {insights.affect.flags.map((f) => <p key={f} className="mt-2 text-sm text-rose-600">⚑ {f}</p>)}
        </div>
      )}
      <div>
        <h3 className="font-semibold">Transcript</h3>
        <pre className="whitespace-pre-wrap text-sm">{insights.transcript ?? "Transcription is not enabled for this workspace."}</pre>
      </div>
    </section>
  );
}

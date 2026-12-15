"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { WordingSuggestion } from "@/lib/ai/job-ad-assistant";

export function JobAdEditor({ initial, onSave }: { initial: string; onSave: (text: string) => void }) {
  const t = useTranslations("employer");
  const [text, setText] = useState(initial);
  const [suggestion, setSuggestion] = useState<WordingSuggestion | null>(null);
  const [accepted, setAccepted] = useState<Set<number>>(new Set());

  async function improve() {
    const res = await fetch("/api/job-ads/improve", { method: "POST", body: JSON.stringify({ text }) });
    setSuggestion(await res.json());
    setAccepted(new Set());
  }

  function apply() {
    if (!suggestion) return;
    let next = text;
    suggestion.changes.forEach((c, i) => {
      if (accepted.has(i)) next = next.replace(c.from, c.to);
    });
    setText(next);
    setSuggestion(null);
  }

  return (
    <div className="grid gap-4 md:grid-cols-[1fr_320px]">
      <textarea className="input min-h-[420px]" value={text} onChange={(e) => setText(e.target.value)} />
      <aside className="space-y-3">
        <button className="btn-secondary w-full" onClick={improve}>{t("improveWording")}</button>
        <p className="text-xs text-slate-500">{t("improveHint")}</p>
        {suggestion?.changes.map((c, i) => (
          <label key={i} className="block rounded border p-2 text-xs">
            <input
              type="checkbox"
              checked={accepted.has(i)}
              onChange={(e) => {
                const s = new Set(accepted);
                if (e.target.checked) s.add(i); else s.delete(i);
                setAccepted(s);
              }}
            />{" "}
            <del>{c.from}</del> → <ins>{c.to}</ins>
            <div className="text-slate-500">{c.reason}</div>
          </label>
        ))}
        {suggestion && <button className="btn-primary w-full" onClick={apply}>Apply selected</button>}
        <button className="btn-primary w-full" onClick={() => onSave(text)}>Save draft</button>
      </aside>
    </div>
  );
}

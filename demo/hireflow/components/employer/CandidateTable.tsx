"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

export type CandidateRow = {
  applicationId: string;
  name: string;
  headline: string | null;
  city: string | null;
  fitScore: number | null;
  status: string;
  rejectionReason: string | null;
  appliedAt: string;
};

function scoreColor(s: number | null) {
  if (s == null) return "bg-slate-200";
  if (s >= 75) return "bg-emerald-500 text-white";
  if (s >= 45) return "bg-amber-300";
  return "bg-rose-400 text-white";
}

export function CandidateTable({ rows }: { rows: CandidateRow[] }) {
  const t = useTranslations("employer");
  const [tab, setTab] = useState<"active" | "auto">("active");

  const active = rows
    .filter((r) => r.rejectionReason !== "auto")
    .sort((a, b) => (b.fitScore ?? -1) - (a.fitScore ?? -1));
  const auto = rows.filter((r) => r.rejectionReason === "auto");
  const visible = tab === "active" ? active : auto;

  return (
    <div>
      <div className="mb-3 flex gap-2">
        <button className={tab === "active" ? "tab-active" : "tab"} onClick={() => setTab("active")}>{t("shortlist")} ({active.length})</button>
        <button className={tab === "auto" ? "tab-active" : "tab"} onClick={() => setTab("auto")}>{t("autoRejected")} ({auto.length})</button>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-slate-500"><th>Name</th><th>City</th><th>{t("matchScore")}</th><th>Status</th><th>Applied</th></tr>
        </thead>
        <tbody>
          {visible.map((r) => (
            <tr key={r.applicationId} className="border-t">
              <td><a href={`applications/${r.applicationId}`} className="font-medium">{r.name}</a><div className="text-xs text-slate-500">{r.headline}</div></td>
              <td>{r.city}</td>
              <td><span className={`rounded px-2 py-0.5 ${scoreColor(r.fitScore)}`}>{r.fitScore ?? "…"}</span></td>
              <td>{r.status}</td>
              <td>{new Date(r.appliedAt).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

"use client";

import Link from "next/link";

import { Chip, ErrorNote, Loading, PageHeader } from "@/components/app/ui";
import { useTraces } from "@/lib/api";
import { fmtDate, fmtMs } from "@/lib/format";

export default function TracesPage() {
  const { data, error, isLoading } = useTraces();
  return (
    <>
      <PageHeader title="Traces" />
      {error ? (
        <ErrorNote error={error} />
      ) : isLoading || !data ? (
        <Loading />
      ) : (
        <ul className="divide-y divide-rule bg-surface">
          {data.map((t) => (
            <li key={t.id}>
              <Link href={`/evals/traces/${t.id}`} className="flex items-center gap-4 px-6 py-3 hover:bg-paper">
                <Chip tone={t.kind === "audit" ? "eu" : "plain"} className="w-28 justify-center">
                  {t.kind.replace("_", " ")}
                </Chip>
                <span className="min-w-0 flex-1 truncate text-[0.9rem]">{t.name}</span>
                <span className="w-20 text-right text-[0.85rem] tabular-nums text-quiet">
                  {t.ended_at ? fmtMs(Date.parse(t.ended_at) - Date.parse(t.created_at)) : "running"}
                </span>
                <span className="hidden w-32 text-right text-[0.85rem] text-quiet sm:block">{fmtDate(t.created_at)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

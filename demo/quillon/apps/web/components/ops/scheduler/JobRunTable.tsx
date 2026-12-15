"use client";

import { useTranslations, useLocale } from "next-intl";
import { useState } from "react";
import { Table, EmptyState, Pagination, DateTime, Badge } from "@quillon/ui";
import type { JobRun } from "@/lib/api/scheduler";

const TONES: Record<string, "neutral" | "info" | "success" | "warning" | "danger"> = {
  running: "info",
  succeeded: "success",
  failed: "danger",
  timed_out: "neutral",
};

export function JobRunTable({ initial, nextCursor, onLoadMore }: { initial: JobRun[]; nextCursor: string | null; onLoadMore: (cursor: string) => Promise<{ items: JobRun[]; next_cursor: string | null }> }) {
  const t = useTranslations("ops");
  const locale = useLocale();
  const [rows, setRows] = useState(initial);
  const [cursor, setCursor] = useState(nextCursor);
  const [loading, setLoading] = useState(false);

  if (rows.length === 0) return <EmptyState title={t("job_run.empty")} />;

  return (
    <>
      <Table
        rowKey="id"
        columns={[
          { key: "started_at", header: t("fields.started_at") },
          { key: "finished_at", header: t("fields.finished_at") },
          { key: "attempt", header: t("fields.attempt") },
          { key: "status", header: t("fields.status") },
        ]}
        rows={rows.map((row) => ({
          id: row.id,
          started_at: row.started_at ? <DateTime value={row.started_at} locale={locale} /> : "—",
          finished_at: row.finished_at ? <DateTime value={row.finished_at} locale={locale} /> : "—",
          attempt: row.attempt ?? "—",
          status: <Badge tone={TONES[row.status] ?? "neutral"}>{t(`status.${row.status}`)}</Badge>,
        }))}
      />
      <Pagination
        nextCursor={cursor}
        loading={loading}
        onNext={async (c) => {
          setLoading(true);
          try {
            const page = await onLoadMore(c);
            setRows((r) => [...r, ...page.items]);
            setCursor(page.next_cursor);
          } finally {
            setLoading(false);
          }
        }}
      />
    </>
  );
}

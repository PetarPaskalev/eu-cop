"use client";

import { useTranslations, useLocale } from "next-intl";
import { useState } from "react";
import { Table, EmptyState, Pagination } from "@quillon/ui";
import type { Job } from "@/lib/api/scheduler";


export function JobTable({ initial, nextCursor, onLoadMore }: { initial: Job[]; nextCursor: string | null; onLoadMore: (cursor: string) => Promise<{ items: Job[]; next_cursor: string | null }> }) {
  const t = useTranslations("ops");
  const locale = useLocale();
  const [rows, setRows] = useState(initial);
  const [cursor, setCursor] = useState(nextCursor);
  const [loading, setLoading] = useState(false);

  if (rows.length === 0) return <EmptyState title={t("job.empty")} />;

  return (
    <>
      <Table
        rowKey="id"
        columns={[
          { key: "name", header: t("fields.name") },
          { key: "cron", header: t("fields.cron") },
          { key: "timezone", header: t("fields.timezone") },
          { key: "target_service", header: t("fields.target_service") },
          { key: "enabled", header: t("fields.enabled") },
        ]}
        rows={rows.map((row) => ({
          id: row.id,
          name: row.name ?? "—",
          cron: row.cron ?? "—",
          timezone: row.timezone ?? "—",
          target_service: row.target_service ?? "—",
          enabled: row.enabled ? "✓" : "—",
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

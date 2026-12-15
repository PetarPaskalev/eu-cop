"use client";

import { useTranslations, useLocale } from "next-intl";
import { useState } from "react";
import { Table, EmptyState, Pagination, DateTime, Badge } from "@quillon/ui";
import type { StatementExport } from "@/lib/api/statements";

const TONES: Record<string, "neutral" | "info" | "success" | "warning" | "danger"> = {
  queued: "info",
  ready: "neutral",
  expired: "neutral",
  failed: "danger",
};

export function StatementExportTable({ initial, nextCursor, onLoadMore }: { initial: StatementExport[]; nextCursor: string | null; onLoadMore: (cursor: string) => Promise<{ items: StatementExport[]; next_cursor: string | null }> }) {
  const t = useTranslations("statements");
  const locale = useLocale();
  const [rows, setRows] = useState(initial);
  const [cursor, setCursor] = useState(nextCursor);
  const [loading, setLoading] = useState(false);

  if (rows.length === 0) return <EmptyState title={t("statement_export.empty")} />;

  return (
    <>
      <Table
        rowKey="id"
        columns={[
          { key: "format", header: t("fields.format") },
          { key: "requested_at", header: t("fields.requested_at") },
          { key: "status", header: t("fields.status") },
        ]}
        rows={rows.map((row) => ({
          id: row.id,
          format: row.format ?? "—",
          requested_at: row.requested_at ? <DateTime value={row.requested_at} locale={locale} /> : "—",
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

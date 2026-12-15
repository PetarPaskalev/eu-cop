"use client";

import { useTranslations, useLocale } from "next-intl";
import { useState } from "react";
import { Table, EmptyState, Pagination, DateTime, Badge } from "@quillon/ui";
import type { Alert } from "@/lib/api/fraud";

const TONES: Record<string, "neutral" | "info" | "success" | "warning" | "danger"> = {
  open: "info",
  investigating: "neutral",
  dismissed: "neutral",
  escalated: "neutral",
};

export function AlertTable({ initial, nextCursor, onLoadMore }: { initial: Alert[]; nextCursor: string | null; onLoadMore: (cursor: string) => Promise<{ items: Alert[]; next_cursor: string | null }> }) {
  const t = useTranslations("ops");
  const locale = useLocale();
  const [rows, setRows] = useState(initial);
  const [cursor, setCursor] = useState(nextCursor);
  const [loading, setLoading] = useState(false);

  if (rows.length === 0) return <EmptyState title={t("alert.empty")} />;

  return (
    <>
      <Table
        rowKey="id"
        columns={[
          { key: "severity", header: t("fields.severity") },
          { key: "raised_at", header: t("fields.raised_at") },
          { key: "status", header: t("fields.status") },
        ]}
        rows={rows.map((row) => ({
          id: row.id,
          severity: row.severity ?? "—",
          raised_at: row.raised_at ? <DateTime value={row.raised_at} locale={locale} /> : "—",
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

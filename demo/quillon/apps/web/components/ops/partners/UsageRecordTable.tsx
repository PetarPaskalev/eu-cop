"use client";

import { useTranslations, useLocale } from "next-intl";
import { useState } from "react";
import { Table, EmptyState, Pagination, Badge } from "@quillon/ui";
import type { UsageRecord } from "@/lib/api/partner-gateway";

const TONES: Record<string, "neutral" | "info" | "success" | "warning" | "danger"> = {
  open: "info",
  closed: "neutral",
  invoiced: "neutral",
};

export function UsageRecordTable({ initial, nextCursor, onLoadMore }: { initial: UsageRecord[]; nextCursor: string | null; onLoadMore: (cursor: string) => Promise<{ items: UsageRecord[]; next_cursor: string | null }> }) {
  const t = useTranslations("ops");
  const locale = useLocale();
  const [rows, setRows] = useState(initial);
  const [cursor, setCursor] = useState(nextCursor);
  const [loading, setLoading] = useState(false);

  if (rows.length === 0) return <EmptyState title={t("usage_record.empty")} />;

  return (
    <>
      <Table
        rowKey="id"
        columns={[
          { key: "period", header: t("fields.period") },
          { key: "api_calls", header: t("fields.api_calls") },
          { key: "active_end_users", header: t("fields.active_end_users") },
          { key: "status", header: t("fields.status") },
        ]}
        rows={rows.map((row) => ({
          id: row.id,
          period: row.period ?? "—",
          api_calls: row.api_calls ?? "—",
          active_end_users: row.active_end_users ?? "—",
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

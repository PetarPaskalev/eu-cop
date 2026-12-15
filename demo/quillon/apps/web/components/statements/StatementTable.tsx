"use client";

import { useTranslations, useLocale } from "next-intl";
import { useState } from "react";
import { Table, EmptyState, Pagination, Money, DateTime, Badge } from "@quillon/ui";
import type { Statement } from "@/lib/api/statements";

const TONES: Record<string, "neutral" | "info" | "success" | "warning" | "danger"> = {
  pending: "info",
  generated: "neutral",
  delivered: "success",
  failed: "danger",
};

export function StatementTable({ initial, nextCursor, onLoadMore }: { initial: Statement[]; nextCursor: string | null; onLoadMore: (cursor: string) => Promise<{ items: Statement[]; next_cursor: string | null }> }) {
  const t = useTranslations("statements");
  const locale = useLocale();
  const [rows, setRows] = useState(initial);
  const [cursor, setCursor] = useState(nextCursor);
  const [loading, setLoading] = useState(false);

  if (rows.length === 0) return <EmptyState title={t("statement.empty")} />;

  return (
    <>
      <Table
        rowKey="id"
        columns={[
          { key: "period_start", header: t("fields.period_start") },
          { key: "period_end", header: t("fields.period_end") },
          { key: "opening_cents", header: t("fields.opening_cents"), align: "right" },
          { key: "closing_cents", header: t("fields.closing_cents"), align: "right" },
          { key: "currency", header: t("fields.currency") },
          { key: "status", header: t("fields.status") },
        ]}
        rows={rows.map((row) => ({
          id: row.id,
          period_start: row.period_start ? <DateTime value={row.period_start} locale={locale} /> : "—",
          period_end: row.period_end ? <DateTime value={row.period_end} locale={locale} /> : "—",
          opening_cents: <Money cents={row.opening_cents} currency={row.currency ?? "EUR"} locale={locale} />,
          closing_cents: <Money cents={row.closing_cents} currency={row.currency ?? "EUR"} locale={locale} />,
          currency: row.currency ?? "—",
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

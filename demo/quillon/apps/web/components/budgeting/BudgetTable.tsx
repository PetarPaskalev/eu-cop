"use client";

import { useTranslations, useLocale } from "next-intl";
import { useState } from "react";
import { Table, EmptyState, Pagination, Money, Badge } from "@quillon/ui";
import type { Budget } from "@/lib/api/budgeting";

const TONES: Record<string, "neutral" | "info" | "success" | "warning" | "danger"> = {
  draft: "info",
  active: "success",
  closed: "neutral",
};

export function BudgetTable({ initial, nextCursor, onLoadMore }: { initial: Budget[]; nextCursor: string | null; onLoadMore: (cursor: string) => Promise<{ items: Budget[]; next_cursor: string | null }> }) {
  const t = useTranslations("budgeting");
  const locale = useLocale();
  const [rows, setRows] = useState(initial);
  const [cursor, setCursor] = useState(nextCursor);
  const [loading, setLoading] = useState(false);

  if (rows.length === 0) return <EmptyState title={t("budget.empty")} />;

  return (
    <>
      <Table
        rowKey="id"
        columns={[
          { key: "month", header: t("fields.month") },
          { key: "total_cents", header: t("fields.total_cents"), align: "right" },
          { key: "currency", header: t("fields.currency") },
          { key: "rollover", header: t("fields.rollover") },
          { key: "status", header: t("fields.status") },
        ]}
        rows={rows.map((row) => ({
          id: row.id,
          month: row.month ?? "—",
          total_cents: <Money cents={row.total_cents} currency={row.currency ?? "EUR"} locale={locale} />,
          currency: row.currency ?? "—",
          rollover: row.rollover ? "✓" : "—",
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

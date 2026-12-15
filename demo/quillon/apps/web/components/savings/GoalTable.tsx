"use client";

import { useTranslations, useLocale } from "next-intl";
import { useState } from "react";
import { Table, EmptyState, Pagination, Money, DateTime, Badge } from "@quillon/ui";
import type { Goal } from "@/lib/api/savings";

const TONES: Record<string, "neutral" | "info" | "success" | "warning" | "danger"> = {
  active: "info",
  reached: "success",
  archived: "neutral",
};

export function GoalTable({ initial, nextCursor, onLoadMore }: { initial: Goal[]; nextCursor: string | null; onLoadMore: (cursor: string) => Promise<{ items: Goal[]; next_cursor: string | null }> }) {
  const t = useTranslations("savings");
  const locale = useLocale();
  const [rows, setRows] = useState(initial);
  const [cursor, setCursor] = useState(nextCursor);
  const [loading, setLoading] = useState(false);

  if (rows.length === 0) return <EmptyState title={t("goal.empty")} />;

  return (
    <>
      <Table
        rowKey="id"
        columns={[
          { key: "name", header: t("fields.name") },
          { key: "target_cents", header: t("fields.target_cents"), align: "right" },
          { key: "saved_cents", header: t("fields.saved_cents"), align: "right" },
          { key: "currency", header: t("fields.currency") },
          { key: "target_date", header: t("fields.target_date") },
          { key: "status", header: t("fields.status") },
        ]}
        rows={rows.map((row) => ({
          id: row.id,
          name: row.name ?? "—",
          target_cents: <Money cents={row.target_cents} currency={row.currency ?? "EUR"} locale={locale} />,
          saved_cents: <Money cents={row.saved_cents} currency={row.currency ?? "EUR"} locale={locale} />,
          currency: row.currency ?? "—",
          target_date: row.target_date ? <DateTime value={row.target_date} locale={locale} /> : "—",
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

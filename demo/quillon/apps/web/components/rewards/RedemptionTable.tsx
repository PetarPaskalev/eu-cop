"use client";

import { useTranslations, useLocale } from "next-intl";
import { useState } from "react";
import { Table, EmptyState, Pagination, Money, DateTime, Badge } from "@quillon/ui";
import type { Redemption } from "@/lib/api/rewards";

const TONES: Record<string, "neutral" | "info" | "success" | "warning" | "danger"> = {
  pending: "info",
  credited: "success",
  reversed: "neutral",
};

export function RedemptionTable({ initial, nextCursor, onLoadMore }: { initial: Redemption[]; nextCursor: string | null; onLoadMore: (cursor: string) => Promise<{ items: Redemption[]; next_cursor: string | null }> }) {
  const t = useTranslations("rewards");
  const locale = useLocale();
  const [rows, setRows] = useState(initial);
  const [cursor, setCursor] = useState(nextCursor);
  const [loading, setLoading] = useState(false);

  if (rows.length === 0) return <EmptyState title={t("redemption.empty")} />;

  return (
    <>
      <Table
        rowKey="id"
        columns={[
          { key: "amount_cents", header: t("fields.amount_cents"), align: "right" },
          { key: "credited_at", header: t("fields.credited_at") },
          { key: "status", header: t("fields.status") },
        ]}
        rows={rows.map((row) => ({
          id: row.id,
          amount_cents: <Money cents={row.amount_cents} currency={row.currency ?? "EUR"} locale={locale} />,
          credited_at: row.credited_at ? <DateTime value={row.credited_at} locale={locale} /> : "—",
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

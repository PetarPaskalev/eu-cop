"use client";

import { useTranslations, useLocale } from "next-intl";
import { useState } from "react";
import { Table, EmptyState, Pagination, Money, DateTime, Badge } from "@quillon/ui";
import type { Transfer } from "@/lib/api/payments";

const TONES: Record<string, "neutral" | "info" | "success" | "warning" | "danger"> = {
  created: "info",
  screening: "neutral",
  submitted: "neutral",
  executed: "success",
  returned: "danger",
  failed: "danger",
};

export function TransferTable({ initial, nextCursor, onLoadMore }: { initial: Transfer[]; nextCursor: string | null; onLoadMore: (cursor: string) => Promise<{ items: Transfer[]; next_cursor: string | null }> }) {
  const t = useTranslations("payments");
  const locale = useLocale();
  const [rows, setRows] = useState(initial);
  const [cursor, setCursor] = useState(nextCursor);
  const [loading, setLoading] = useState(false);

  if (rows.length === 0) return <EmptyState title={t("transfer.empty")} />;

  return (
    <>
      <Table
        rowKey="id"
        columns={[
          { key: "amount_cents", header: t("fields.amount_cents"), align: "right" },
          { key: "currency", header: t("fields.currency") },
          { key: "reference", header: t("fields.reference") },
          { key: "scheme", header: t("fields.scheme") },
          { key: "executed_at", header: t("fields.executed_at") },
          { key: "status", header: t("fields.status") },
        ]}
        rows={rows.map((row) => ({
          id: row.id,
          amount_cents: <Money cents={row.amount_cents} currency={row.currency ?? "EUR"} locale={locale} />,
          currency: row.currency ?? "—",
          reference: row.reference ?? "—",
          scheme: row.scheme ?? "—",
          executed_at: row.executed_at ? <DateTime value={row.executed_at} locale={locale} /> : "—",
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

"use client";

import { useTranslations, useLocale } from "next-intl";
import { useState } from "react";
import { Table, EmptyState, Pagination, Money, DateTime, Badge } from "@quillon/ui";
import type { Dispute } from "@/lib/api/disputes";

const TONES: Record<string, "neutral" | "info" | "success" | "warning" | "danger"> = {
  open: "info",
  evidence_required: "neutral",
  submitted: "neutral",
  won: "success",
  lost: "danger",
  closed: "neutral",
};

export function DisputeTable({ initial, nextCursor, onLoadMore }: { initial: Dispute[]; nextCursor: string | null; onLoadMore: (cursor: string) => Promise<{ items: Dispute[]; next_cursor: string | null }> }) {
  const t = useTranslations("disputes");
  const locale = useLocale();
  const [rows, setRows] = useState(initial);
  const [cursor, setCursor] = useState(nextCursor);
  const [loading, setLoading] = useState(false);

  if (rows.length === 0) return <EmptyState title={t("dispute.empty")} />;

  return (
    <>
      <Table
        rowKey="id"
        columns={[
          { key: "reason", header: t("fields.reason") },
          { key: "amount_cents", header: t("fields.amount_cents"), align: "right" },
          { key: "currency", header: t("fields.currency") },
          { key: "opened_at", header: t("fields.opened_at") },
          { key: "status", header: t("fields.status") },
        ]}
        rows={rows.map((row) => ({
          id: row.id,
          reason: row.reason ?? "—",
          amount_cents: <Money cents={row.amount_cents} currency={row.currency ?? "EUR"} locale={locale} />,
          currency: row.currency ?? "—",
          opened_at: row.opened_at ? <DateTime value={row.opened_at} locale={locale} /> : "—",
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

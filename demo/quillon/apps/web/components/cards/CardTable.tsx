"use client";

import { useTranslations, useLocale } from "next-intl";
import { useState } from "react";
import { Table, EmptyState, Pagination, Badge } from "@quillon/ui";
import type { Card } from "@/lib/api/cards";

const TONES: Record<string, "neutral" | "info" | "success" | "warning" | "danger"> = {
  ordered: "info",
  active: "success",
  frozen: "neutral",
  blocked: "danger",
  expired: "neutral",
};

export function CardTable({ initial, nextCursor, onLoadMore }: { initial: Card[]; nextCursor: string | null; onLoadMore: (cursor: string) => Promise<{ items: Card[]; next_cursor: string | null }> }) {
  const t = useTranslations("cards");
  const locale = useLocale();
  const [rows, setRows] = useState(initial);
  const [cursor, setCursor] = useState(nextCursor);
  const [loading, setLoading] = useState(false);

  if (rows.length === 0) return <EmptyState title={t("card.empty")} />;

  return (
    <>
      <Table
        rowKey="id"
        columns={[
          { key: "product", header: t("fields.product") },
          { key: "last4", header: t("fields.last4") },
          { key: "expiry_month", header: t("fields.expiry_month") },
          { key: "expiry_year", header: t("fields.expiry_year") },
          { key: "network", header: t("fields.network") },
          { key: "status", header: t("fields.status") },
        ]}
        rows={rows.map((row) => ({
          id: row.id,
          product: row.product ?? "—",
          last4: row.last4 ?? "—",
          expiry_month: row.expiry_month ?? "—",
          expiry_year: row.expiry_year ?? "—",
          network: row.network ?? "—",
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

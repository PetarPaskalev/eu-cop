"use client";

import { useTranslations, useLocale } from "next-intl";
import { useState } from "react";
import { Table, EmptyState, Pagination, Money, DateTime } from "@quillon/ui";
import type { Policy } from "@/lib/api/insurance-policies";

const TONES: Record<string, "neutral" | "info" | "success" | "warning" | "danger"> = {
  quoted: "info",
  active: "success",
  lapsed: "neutral",
  ended: "neutral",
};

export function PolicyTable({ initial, nextCursor, onLoadMore }: { initial: Policy[]; nextCursor: string | null; onLoadMore: (cursor: string) => Promise<{ items: Policy[]; next_cursor: string | null }> }) {
  const t = useTranslations("insurance");
  const locale = useLocale();
  const [rows, setRows] = useState(initial);
  const [cursor, setCursor] = useState(nextCursor);
  const [loading, setLoading] = useState(false);

  if (rows.length === 0) return <EmptyState title={t("policy.empty")} />;

  return (
    <>
      <Table
        rowKey="id"
        columns={[
          { key: "product", header: t("fields.product") },
          { key: "policy_number", header: t("fields.policy_number") },
          { key: "starts_on", header: t("fields.starts_on") },
          { key: "ends_on", header: t("fields.ends_on") },
          { key: "premium_cents", header: t("fields.premium_cents"), align: "right" },
          { key: "currency", header: t("fields.currency") },
        ]}
        rows={rows.map((row) => ({
          id: row.id,
          product: row.product ?? "—",
          policy_number: row.policy_number ?? "—",
          starts_on: row.starts_on ? <DateTime value={row.starts_on} locale={locale} /> : "—",
          ends_on: row.ends_on ? <DateTime value={row.ends_on} locale={locale} /> : "—",
          premium_cents: <Money cents={row.premium_cents} currency={row.currency ?? "EUR"} locale={locale} />,
          currency: row.currency ?? "—",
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

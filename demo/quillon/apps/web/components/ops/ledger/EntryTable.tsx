"use client";

import { useTranslations, useLocale } from "next-intl";
import { useState } from "react";
import { Table, EmptyState, Pagination, Money, DateTime } from "@quillon/ui";
import type { Entry } from "@/lib/api/ledger";


export function EntryTable({ initial, nextCursor, onLoadMore }: { initial: Entry[]; nextCursor: string | null; onLoadMore: (cursor: string) => Promise<{ items: Entry[]; next_cursor: string | null }> }) {
  const t = useTranslations("ops");
  const locale = useLocale();
  const [rows, setRows] = useState(initial);
  const [cursor, setCursor] = useState(nextCursor);
  const [loading, setLoading] = useState(false);

  if (rows.length === 0) return <EmptyState title={t("entry.empty")} />;

  return (
    <>
      <Table
        rowKey="id"
        columns={[
          { key: "direction", header: t("fields.direction") },
          { key: "amount_cents", header: t("fields.amount_cents"), align: "right" },
          { key: "currency", header: t("fields.currency") },
          { key: "booked_at", header: t("fields.booked_at") },
          { key: "value_date", header: t("fields.value_date") },
        ]}
        rows={rows.map((row) => ({
          id: row.id,
          direction: row.direction ?? "—",
          amount_cents: <Money cents={row.amount_cents} currency={row.currency ?? "EUR"} locale={locale} />,
          currency: row.currency ?? "—",
          booked_at: row.booked_at ? <DateTime value={row.booked_at} locale={locale} /> : "—",
          value_date: row.value_date ? <DateTime value={row.value_date} locale={locale} /> : "—",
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

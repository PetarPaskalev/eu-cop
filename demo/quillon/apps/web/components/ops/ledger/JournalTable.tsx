"use client";

import { useTranslations, useLocale } from "next-intl";
import { useState } from "react";
import { Table, EmptyState, Pagination, DateTime, Badge } from "@quillon/ui";
import type { Journal } from "@/lib/api/ledger";

const TONES: Record<string, "neutral" | "info" | "success" | "warning" | "danger"> = {
  pending: "info",
  posted: "success",
  reversed: "neutral",
};

export function JournalTable({ initial, nextCursor, onLoadMore }: { initial: Journal[]; nextCursor: string | null; onLoadMore: (cursor: string) => Promise<{ items: Journal[]; next_cursor: string | null }> }) {
  const t = useTranslations("ops");
  const locale = useLocale();
  const [rows, setRows] = useState(initial);
  const [cursor, setCursor] = useState(nextCursor);
  const [loading, setLoading] = useState(false);

  if (rows.length === 0) return <EmptyState title={t("journal.empty")} />;

  return (
    <>
      <Table
        rowKey="id"
        columns={[
          { key: "source", header: t("fields.source") },
          { key: "external_ref", header: t("fields.external_ref") },
          { key: "posted_at", header: t("fields.posted_at") },
          { key: "status", header: t("fields.status") },
        ]}
        rows={rows.map((row) => ({
          id: row.id,
          source: row.source ?? "—",
          external_ref: row.external_ref ?? "—",
          posted_at: row.posted_at ? <DateTime value={row.posted_at} locale={locale} /> : "—",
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

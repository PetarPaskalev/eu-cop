"use client";

import { useTranslations, useLocale } from "next-intl";
import { useState } from "react";
import { Table, EmptyState, Pagination, Badge } from "@quillon/ui";
import type { LedgerAccount } from "@/lib/api/ledger";

const TONES: Record<string, "neutral" | "info" | "success" | "warning" | "danger"> = {
  open: "info",
  closed: "neutral",
};

export function LedgerAccountTable({ initial, nextCursor, onLoadMore }: { initial: LedgerAccount[]; nextCursor: string | null; onLoadMore: (cursor: string) => Promise<{ items: LedgerAccount[]; next_cursor: string | null }> }) {
  const t = useTranslations("ops");
  const locale = useLocale();
  const [rows, setRows] = useState(initial);
  const [cursor, setCursor] = useState(nextCursor);
  const [loading, setLoading] = useState(false);

  if (rows.length === 0) return <EmptyState title={t("ledger_account.empty")} />;

  return (
    <>
      <Table
        rowKey="id"
        columns={[
          { key: "code", header: t("fields.code") },
          { key: "name", header: t("fields.name") },
          { key: "kind", header: t("fields.kind") },
          { key: "currency", header: t("fields.currency") },
          { key: "status", header: t("fields.status") },
        ]}
        rows={rows.map((row) => ({
          id: row.id,
          code: row.code ?? "—",
          name: row.name ?? "—",
          kind: row.kind ?? "—",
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

"use client";

import { useTranslations, useLocale } from "next-intl";
import { useState } from "react";
import { Table, EmptyState, Pagination, Badge } from "@quillon/ui";
import type { Macro } from "@/lib/api/support-desk";

const TONES: Record<string, "neutral" | "info" | "success" | "warning" | "danger"> = {
  active: "info",
  archived: "neutral",
};

export function MacroTable({ initial, nextCursor, onLoadMore }: { initial: Macro[]; nextCursor: string | null; onLoadMore: (cursor: string) => Promise<{ items: Macro[]; next_cursor: string | null }> }) {
  const t = useTranslations("ops");
  const locale = useLocale();
  const [rows, setRows] = useState(initial);
  const [cursor, setCursor] = useState(nextCursor);
  const [loading, setLoading] = useState(false);

  if (rows.length === 0) return <EmptyState title={t("macro.empty")} />;

  return (
    <>
      <Table
        rowKey="id"
        columns={[
          { key: "title", header: t("fields.title") },
          { key: "locale", header: t("fields.locale") },
          { key: "status", header: t("fields.status") },
        ]}
        rows={rows.map((row) => ({
          id: row.id,
          title: row.title ?? "—",
          locale: row.locale ?? "—",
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

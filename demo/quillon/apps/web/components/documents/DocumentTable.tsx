"use client";

import { useTranslations, useLocale } from "next-intl";
import { useState } from "react";
import { Table, EmptyState, Pagination, Badge } from "@quillon/ui";
import type { Document } from "@/lib/api/documents";

const TONES: Record<string, "neutral" | "info" | "success" | "warning" | "danger"> = {
  uploading: "info",
  available: "neutral",
  archived: "neutral",
};

export function DocumentTable({ initial, nextCursor, onLoadMore }: { initial: Document[]; nextCursor: string | null; onLoadMore: (cursor: string) => Promise<{ items: Document[]; next_cursor: string | null }> }) {
  const t = useTranslations("common");
  const locale = useLocale();
  const [rows, setRows] = useState(initial);
  const [cursor, setCursor] = useState(nextCursor);
  const [loading, setLoading] = useState(false);

  if (rows.length === 0) return <EmptyState title={t("document.empty")} />;

  return (
    <>
      <Table
        rowKey="id"
        columns={[
          { key: "kind", header: t("fields.kind") },
          { key: "storage_key", header: t("fields.storage_key") },
          { key: "sha256", header: t("fields.sha256") },
          { key: "size_bytes", header: t("fields.size_bytes") },
          { key: "status", header: t("fields.status") },
        ]}
        rows={rows.map((row) => ({
          id: row.id,
          kind: row.kind ?? "—",
          storage_key: row.storage_key ?? "—",
          sha256: row.sha256 ?? "—",
          size_bytes: row.size_bytes ?? "—",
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

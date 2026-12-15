"use client";

import { useTranslations, useLocale } from "next-intl";
import { useState } from "react";
import { Table, EmptyState, Pagination, Badge } from "@quillon/ui";
import type { SlaPolicy } from "@/lib/api/support-desk";

const TONES: Record<string, "neutral" | "info" | "success" | "warning" | "danger"> = {
  active: "info",
  inactive: "neutral",
};

export function SlaPolicyTable({ initial, nextCursor, onLoadMore }: { initial: SlaPolicy[]; nextCursor: string | null; onLoadMore: (cursor: string) => Promise<{ items: SlaPolicy[]; next_cursor: string | null }> }) {
  const t = useTranslations("ops");
  const locale = useLocale();
  const [rows, setRows] = useState(initial);
  const [cursor, setCursor] = useState(nextCursor);
  const [loading, setLoading] = useState(false);

  if (rows.length === 0) return <EmptyState title={t("sla_policy.empty")} />;

  return (
    <>
      <Table
        rowKey="id"
        columns={[
          { key: "name", header: t("fields.name") },
          { key: "priority", header: t("fields.priority") },
          { key: "first_response_minutes", header: t("fields.first_response_minutes") },
          { key: "resolution_minutes", header: t("fields.resolution_minutes") },
          { key: "status", header: t("fields.status") },
        ]}
        rows={rows.map((row) => ({
          id: row.id,
          name: row.name ?? "—",
          priority: row.priority ?? "—",
          first_response_minutes: row.first_response_minutes ?? "—",
          resolution_minutes: row.resolution_minutes ?? "—",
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

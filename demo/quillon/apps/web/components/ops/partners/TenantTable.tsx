"use client";

import { useTranslations, useLocale } from "next-intl";
import { useState } from "react";
import { Table, EmptyState, Pagination, Badge } from "@quillon/ui";
import type { Tenant } from "@/lib/api/partner-gateway";

const TONES: Record<string, "neutral" | "info" | "success" | "warning" | "danger"> = {
  prospect: "info",
  onboarding: "neutral",
  live: "success",
  suspended: "neutral",
};

export function TenantTable({ initial, nextCursor, onLoadMore }: { initial: Tenant[]; nextCursor: string | null; onLoadMore: (cursor: string) => Promise<{ items: Tenant[]; next_cursor: string | null }> }) {
  const t = useTranslations("ops");
  const locale = useLocale();
  const [rows, setRows] = useState(initial);
  const [cursor, setCursor] = useState(nextCursor);
  const [loading, setLoading] = useState(false);

  if (rows.length === 0) return <EmptyState title={t("tenant.empty")} />;

  return (
    <>
      <Table
        rowKey="id"
        columns={[
          { key: "legal_name", header: t("fields.legal_name") },
          { key: "country", header: t("fields.country") },
          { key: "bic", header: t("fields.bic") },
          { key: "status", header: t("fields.status") },
        ]}
        rows={rows.map((row) => ({
          id: row.id,
          legal_name: row.legal_name ?? "—",
          country: row.country ?? "—",
          bic: row.bic ?? "—",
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

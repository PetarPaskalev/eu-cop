"use client";

import { useTranslations, useLocale } from "next-intl";
import { useState } from "react";
import { Table, EmptyState, Pagination, DateTime } from "@quillon/ui";
import type { Device } from "@/lib/api/accounts";

const TONES: Record<string, "neutral" | "info" | "success" | "warning" | "danger"> = {
  pending: "info",
  trusted: "neutral",
  revoked: "neutral",
};

export function DeviceTable({ initial, nextCursor, onLoadMore }: { initial: Device[]; nextCursor: string | null; onLoadMore: (cursor: string) => Promise<{ items: Device[]; next_cursor: string | null }> }) {
  const t = useTranslations("settings");
  const locale = useLocale();
  const [rows, setRows] = useState(initial);
  const [cursor, setCursor] = useState(nextCursor);
  const [loading, setLoading] = useState(false);

  if (rows.length === 0) return <EmptyState title={t("device.empty")} />;

  return (
    <>
      <Table
        rowKey="id"
        columns={[
          { key: "platform", header: t("fields.platform") },
          { key: "os_version", header: t("fields.os_version") },
          { key: "app_version", header: t("fields.app_version") },
          { key: "push_capable", header: t("fields.push_capable") },
          { key: "last_seen_at", header: t("fields.last_seen_at") },
          { key: "trusted", header: t("fields.trusted") },
        ]}
        rows={rows.map((row) => ({
          id: row.id,
          platform: row.platform ?? "—",
          os_version: row.os_version ?? "—",
          app_version: row.app_version ?? "—",
          push_capable: row.push_capable ? "✓" : "—",
          last_seen_at: row.last_seen_at ? <DateTime value={row.last_seen_at} locale={locale} /> : "—",
          trusted: row.trusted ? "✓" : "—",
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

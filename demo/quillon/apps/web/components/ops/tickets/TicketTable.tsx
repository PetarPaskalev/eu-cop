"use client";

import { useTranslations, useLocale } from "next-intl";
import { useState } from "react";
import { Table, EmptyState, Pagination, Badge } from "@quillon/ui";
import type { Ticket } from "@/lib/api/support-desk";

const TONES: Record<string, "neutral" | "info" | "success" | "warning" | "danger"> = {
  new: "info",
  open: "neutral",
  pending: "neutral",
  solved: "neutral",
  closed: "neutral",
};

export function TicketTable({ initial, nextCursor, onLoadMore }: { initial: Ticket[]; nextCursor: string | null; onLoadMore: (cursor: string) => Promise<{ items: Ticket[]; next_cursor: string | null }> }) {
  const t = useTranslations("ops");
  const locale = useLocale();
  const [rows, setRows] = useState(initial);
  const [cursor, setCursor] = useState(nextCursor);
  const [loading, setLoading] = useState(false);

  if (rows.length === 0) return <EmptyState title={t("ticket.empty")} />;

  return (
    <>
      <Table
        rowKey="id"
        columns={[
          { key: "subject", header: t("fields.subject") },
          { key: "channel", header: t("fields.channel") },
          { key: "priority", header: t("fields.priority") },
          { key: "status", header: t("fields.status") },
        ]}
        rows={rows.map((row) => ({
          id: row.id,
          subject: row.subject ?? "—",
          channel: row.channel ?? "—",
          priority: row.priority ?? "—",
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

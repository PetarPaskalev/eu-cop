"use client";

import { useTranslations, useLocale } from "next-intl";
import { useState } from "react";
import { Table, EmptyState, Pagination, DateTime, Badge } from "@quillon/ui";
import type { ReferralCode } from "@/lib/api/referrals";

const TONES: Record<string, "neutral" | "info" | "success" | "warning" | "danger"> = {
  active: "info",
  exhausted: "neutral",
  expired: "neutral",
};

export function ReferralCodeTable({ initial, nextCursor, onLoadMore }: { initial: ReferralCode[]; nextCursor: string | null; onLoadMore: (cursor: string) => Promise<{ items: ReferralCode[]; next_cursor: string | null }> }) {
  const t = useTranslations("rewards");
  const locale = useLocale();
  const [rows, setRows] = useState(initial);
  const [cursor, setCursor] = useState(nextCursor);
  const [loading, setLoading] = useState(false);

  if (rows.length === 0) return <EmptyState title={t("referral_code.empty")} />;

  return (
    <>
      <Table
        rowKey="id"
        columns={[
          { key: "code", header: t("fields.code") },
          { key: "max_uses", header: t("fields.max_uses") },
          { key: "uses", header: t("fields.uses") },
          { key: "expires_on", header: t("fields.expires_on") },
          { key: "status", header: t("fields.status") },
        ]}
        rows={rows.map((row) => ({
          id: row.id,
          code: row.code ?? "—",
          max_uses: row.max_uses ?? "—",
          uses: row.uses ?? "—",
          expires_on: row.expires_on ? <DateTime value={row.expires_on} locale={locale} /> : "—",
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

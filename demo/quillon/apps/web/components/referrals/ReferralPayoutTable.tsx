"use client";

import { useTranslations, useLocale } from "next-intl";
import { useState } from "react";
import { Table, EmptyState, Pagination, Money, DateTime, Badge } from "@quillon/ui";
import type { ReferralPayout } from "@/lib/api/referrals";

const TONES: Record<string, "neutral" | "info" | "success" | "warning" | "danger"> = {
  pending: "info",
  paid: "success",
  clawed_back: "neutral",
};

export function ReferralPayoutTable({ initial, nextCursor, onLoadMore }: { initial: ReferralPayout[]; nextCursor: string | null; onLoadMore: (cursor: string) => Promise<{ items: ReferralPayout[]; next_cursor: string | null }> }) {
  const t = useTranslations("rewards");
  const locale = useLocale();
  const [rows, setRows] = useState(initial);
  const [cursor, setCursor] = useState(nextCursor);
  const [loading, setLoading] = useState(false);

  if (rows.length === 0) return <EmptyState title={t("referral_payout.empty")} />;

  return (
    <>
      <Table
        rowKey="id"
        columns={[
          { key: "amount_cents", header: t("fields.amount_cents"), align: "right" },
          { key: "paid_at", header: t("fields.paid_at") },
          { key: "status", header: t("fields.status") },
        ]}
        rows={rows.map((row) => ({
          id: row.id,
          amount_cents: <Money cents={row.amount_cents} currency={row.currency ?? "EUR"} locale={locale} />,
          paid_at: row.paid_at ? <DateTime value={row.paid_at} locale={locale} /> : "—",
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

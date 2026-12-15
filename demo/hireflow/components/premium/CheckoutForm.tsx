"use client";

import { useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { candidatePremium, formatEUR } from "@/config/pricing";
import { Link } from "@/i18n/routing";

export function CheckoutForm() {
  const t = useTranslations("checkout");
  const locale = useLocale();
  const [autoRenew, setAutoRenew] = useState(true);
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);

  const intro = formatEUR(candidatePremium.introPrice, locale);
  const price = formatEUR(candidatePremium.monthlyPrice, locale);

  async function submit() {
    setLoading(true);
    const res = await fetch("/api/billing/checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ autoRenew, locale }),
    });
    const { url } = (await res.json()) as { url: string };
    window.location.href = url;
  }

  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      <p className="text-lg font-semibold">{t("summary", { intro, months: candidatePremium.introMonths })}</p>

      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" checked={autoRenew} onChange={(e) => setAutoRenew(e.target.checked)} />
        <span>{t("autoRenew", { price })}</span>
      </label>

      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" required checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
        <span>
          <Link href="/legal/terms" className="underline">{t("terms")}</Link>
        </span>
      </label>

      <button type="submit" disabled={!accepted || loading} className="btn-primary w-full">
        {t("submit")}
      </button>
      <p className="text-center text-xs text-slate-500">{t("secure")}</p>
    </form>
  );
}
